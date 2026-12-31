#!/usr/bin/env python3
"""Static checks for a QMK (or Vial) keyboard folder, no build needed.

Checks: keyboard.json / info.json placement; per-layer LAYOUT argument count
in every keymap.c and keymap.json against the keyboard.json layout length;
APIs removed by QMK breaking-change cycles 2025-08 .. 2026-08; feature flags
placed at the wrong level; Vial placeholders. With --qmk-home it also runs
`qmk lint` and `qmk doctor -n` against that tree and confirms they wrote
nothing into it.

Output lines start with ERROR, WARN, OK, INFO or SKIP.
Exit status: 0 no errors, 1 at least one ERROR, 2 not a keyboard folder
or invalid JSON.
"""

import argparse
import filecmp
import glob
import json
import os
import re
import shutil
import subprocess
import sys

# Removed or renamed upstream (qmk_firmware docs/ChangeLog, checked 2026-12).
# (regex, cycle, message)
REMOVED_APIS = [
    (r"\bisLeftHand\b", "2026-05-31", "isLeftHand was removed: use is_keyboard_left() from split_util.h"),
    (r"\bFORCE_NKRO\b", "2026-05-31", "FORCE_NKRO was removed: use keyboard.json/keymap.json "
                                      "host.default.nkro or #define NKRO_DEFAULT_ON true"),
    (r'"force_nkro"', "2026-05-31", "usb.force_nkro was removed: use host.default.nkro"),
    (r"\baction->state\b|\baction\.state\b", "2025-11-30",
     "tap dance state moved out of the action: use tap_dance_get_state(idx) (returns a pointer, use ->)"),
    (r"\b(setPinInput|setPinInputHigh|setPinInputLow|setPinOutput|setPinOutputPushPull|setPinOutputOpenDrain|"
     r"writePinHigh|writePinLow|writePin|readPin|togglePin)\s*\(", "2026-02-22",
     "Arduino-style GPIO macros were removed: use gpio_set_pin_input(), gpio_write_pin_high(), gpio_read_pin() ..."),
    (r"\bVIA_EEPROM_CUSTOM_CONFIG_SIZE\b", "2026-08-30",
     "VIA_EEPROM_CUSTOM_CONFIG_SIZE is being migrated to EECONFIG_KB_DATA_SIZE"),
    (r"\bCOMBO_COUNT\b", "long removed", "COMBO_COUNT is gone: QMK sizes key_combos[] itself; delete the define"),
    (r"\bqk_tap_dance_action_t\b", "long removed", "qk_tap_dance_action_t was renamed tap_dance_action_t"),
]

MEDIA_KEYS = re.compile(r"\bKC_(MPLY|MUTE|VOLU|VOLD|MNXT|MPRV|MSTP|BRIU|BRID|"
                        r"MEDIA_\w+|AUDIO_\w+|BRIGHTNESS_\w+)\b")
SHIFTED_KEYCODES = re.compile(
    r"KC_(TILD|EXLM|AT|HASH|DLR|PERC|CIRC|AMPR|ASTR|LPRN|RPRN|UNDS|PLUS|LCBR|RCBR|"
    r"PIPE|COLN|DQUO|DQT|LABK|LT|RABK|GT|QUES)$"
)


class Report:
    def __init__(self):
        self.lines, self.errors = [], 0

    def add(self, level, msg):
        if level == "ERROR":
            self.errors += 1
        self.lines.append("%-5s %s" % (level, msg))


def read_text(path):
    with open(path, encoding="utf-8", errors="replace") as fh:
        return fh.read()


def strip_c_comments(text):
    # Preserve newlines inside /* ... */ so subsequent line numbers stay accurate.
    text = re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group(0)), text, flags=re.S)
    return re.sub(r"//[^\n]*", "", text)


class InvalidJSON(ValueError):
    pass


def load_json(path):
    # QMK json files are strict JSON; tolerate // comments some keymaps carry
    try:
        # [ \t] not \s: keep newlines so the error's line number is right
        return json.loads(re.sub(r"^[ \t]*//[^\n]*$", "", read_text(path), flags=re.M))
    except ValueError as e:
        raise InvalidJSON("%s: invalid JSON: %s" % (path, e))


def kb_and_parent_dirs(kb_dir):
    """kb_dir, then 3 parents: QMK merges info.json and rules.mk from parent folders."""
    dirs = [kb_dir]
    for _ in range(3):
        dirs.append(os.path.dirname(dirs[-1]))
    return dirs


# ---------------------------------------------------------------- layouts

def layout_lengths(kb_dir):
    """{layout_name: key_count} from keyboard.json (plus parent info.json files) and layout_aliases."""
    lengths, aliases = {}, {}
    candidates = [os.path.join(kb_dir, "keyboard.json")]
    candidates += [os.path.join(d, "info.json") for d in kb_and_parent_dirs(kb_dir)]
    for path in candidates:
        if not os.path.isfile(path):
            continue
        data = load_json(path)
        for name, spec in (data.get("layouts") or {}).items():
            if isinstance(spec, dict) and "layout" in spec:
                lengths.setdefault(name, len(spec["layout"]))
        aliases.update(data.get("layout_aliases") or {})
    for alias, target in aliases.items():
        if target in lengths:
            lengths.setdefault(alias, lengths[target])
    return lengths


def header_layouts(kb_dir):
    """{macro: (arg_count, header)} for #define LAYOUT*(...) in <kb>.h headers (legacy)."""
    found = {}
    for path in glob.glob(os.path.join(kb_dir, "*.h")):
        text = strip_c_comments(read_text(path).replace("\\\n", " "))
        for m in re.finditer(r"#\s*define\s+(LAYOUT\w*)\s*\(([^)]*)\)", text):
            found[m.group(1)] = (len([a for a in m.group(2).split(",") if a.strip()]), os.path.basename(path))
    return found


def split_args(text):
    """Split a macro argument list on top-level commas."""
    args, depth, cur = [], 0, []
    for ch in text:
        if ch in "([{":
            depth += 1
        elif ch in ")]}":
            depth -= 1
        if ch == "," and depth == 0:
            args.append("".join(cur).strip())
            cur = []
        else:
            cur.append(ch)
    if "".join(cur).strip():
        args.append("".join(cur).strip())
    return [a for a in args if a]


def keymap_c_layers(path):
    """[(layer, macro, arg_count)] for each `[L] = MACRO(...)` in the keymaps[] array."""
    text = strip_c_comments(read_text(path))
    m = re.search(r"keymaps\s*\[\s*\]\s*\[[^\]]*\]\s*\[[^\]]*\]\s*=\s*\{", text)
    if not m:
        return []
    layers, i = [], m.end()
    for lm in re.finditer(r"\[\s*([^\]]+?)\s*\]\s*=\s*([A-Za-z_]\w*)\s*\(", text[i:]):
        start = i + lm.end()
        depth, j = 1, start
        while j < len(text) and depth:
            depth += {"(": 1, ")": -1}.get(text[j], 0)
            j += 1
        layers.append((lm.group(1), lm.group(2), len(split_args(text[start:j - 1]))))
    return layers


def check_layouts(kb_dir, rep):
    lengths = layout_lengths(kb_dir)
    headers = header_layouts(kb_dir)
    if lengths and headers:
        both = sorted(set(lengths) & set(headers))
        if both:
            rep.add("WARN", "%s defined both in keyboard.json and %s: QMK generates the macro from "
                            "keyboard.json; drop the header macro so the two can't drift" % (
                                ", ".join(both), ", ".join(sorted({headers[b][1] for b in both}))))
    cfg = os.path.join(kb_dir, "config.h")
    if lengths and os.path.isfile(cfg) and re.search(r"#\s*define\s+MATRIX_(ROWS|COLS)\b", strip_c_comments(read_text(cfg))):
        rep.add("WARN", "config.h defines MATRIX_ROWS/MATRIX_COLS: QMK lets config.h win over keyboard.json's "
                        "matrix; remove them unless keyboard.json can't express the matrix")
    sizes = {k: v[0] for k, v in headers.items()}
    sizes.update(lengths)
    if not sizes:
        rep.add("SKIP", "no layouts in keyboard.json/info.json or LAYOUT macro in a header; arg counts unchecked")
        return
    rep.add("INFO", "layouts: %s" % ", ".join("%s=%d" % kv for kv in sorted(sizes.items())))
    for km_dir in sorted(glob.glob(os.path.join(kb_dir, "keymaps", "*"))):
        km = os.path.basename(km_dir)
        c_path, j_path = os.path.join(km_dir, "keymap.c"), os.path.join(km_dir, "keymap.json")
        if os.path.isfile(c_path):
            layers = keymap_c_layers(c_path)
            if not layers:
                rep.add("SKIP", "keymaps/%s/keymap.c: no `keymaps[][MATRIX_ROWS][MATRIX_COLS]` array found" % km)
            for layer, macro, n in layers:
                if macro not in sizes:
                    rep.add("SKIP", "keymaps/%s layer %s: macro %s is not a known layout (wrapper?); not counted" % (
                        km, layer, macro))
                elif n == sizes[macro]:
                    rep.add("OK", "keymaps/%s layer %s: %d args" % (km, layer, n))
                else:
                    rep.add("ERROR", "keymaps/%s layer %s: %s has %d args, layout has %d" % (
                        km, layer, macro, n, sizes[macro]))
        if os.path.isfile(j_path):
            data = load_json(j_path)
            macro = data.get("layout", "LAYOUT")
            for idx, layer in enumerate(data.get("layers") or []):
                if macro in sizes and len(layer) != sizes[macro]:
                    rep.add("ERROR", "keymaps/%s/keymap.json layer %d: %d keys, %s has %d" % (
                        km, idx, len(layer), macro, sizes[macro]))
                elif macro in sizes:
                    rep.add("OK", "keymaps/%s/keymap.json layer %d: %d keys" % (km, idx, len(layer)))


# ---------------------------------------------------------------- other checks

def check_json_placement(kb_dir, rep):
    kj, ij = os.path.join(kb_dir, "keyboard.json"), os.path.join(kb_dir, "info.json")
    if os.path.isfile(kj) and os.path.isfile(ij):
        rep.add("ERROR", "info.json next to keyboard.json: QMK reports 'Invalid info.json location'. Merge its "
                         "keys into keyboard.json (or move shared keys to the parent folder's info.json); "
                         "do not just delete it")
    elif os.path.isfile(ij):
        rep.add("WARN", "info.json without keyboard.json: QMK warns 'Build marker keyboard.json not found'; "
                        "rename/merge into keyboard.json (`qmk migrate` helps)")
    elif os.path.isfile(kj):
        rep.add("OK", "keyboard.json is the build marker")
    else:
        rep.add("WARN", "no keyboard.json here; is this the keyboard folder (the one with keymaps/)?")


def source_files(kb_dir):
    for path in glob.glob(os.path.join(kb_dir, "**", "*"), recursive=True):
        if os.path.isfile(path) and path.endswith((".c", ".h", ".json", ".mk")):
            yield path


def check_removed_apis(kb_dir, rep):
    hits = 0
    for path in source_files(kb_dir):
        text = read_text(path)
        if path.endswith((".c", ".h")):
            text = strip_c_comments(text)
        for pattern, cycle, msg in REMOVED_APIS:
            for m in re.finditer(pattern, text):
                line = text.count("\n", 0, m.start()) + 1
                rep.add("WARN", "%s:%d: %s (QMK %s). Vial lags upstream, so this may still build there" % (
                    os.path.relpath(path, kb_dir), line, msg, cycle))
                hits += 1
                break
    if not hits:
        rep.add("OK", "no APIs from the 2025-08..2026-08 removal list")


def features_enabled(kb_dir, km_dir):
    """Lower-cased feature names enabled via info/keyboard.json features or rules.mk at any level."""
    features = {}
    dirs = kb_and_parent_dirs(kb_dir)[::-1]  # farthest first, so nearer settings win
    jsons = [os.path.join(d, "info.json") for d in dirs] + [os.path.join(kb_dir, "keyboard.json")]
    for path in jsons:
        if os.path.isfile(path):
            features.update(load_json(path).get("features") or {})
    for d in dirs + [km_dir]:
        rules = os.path.join(d, "rules.mk")
        if os.path.isfile(rules):
            for m in re.finditer(r"^\s*(\w+)_ENABLE\s*[:+]?=\s*(yes|no)\b", read_text(rules), flags=re.M):
                features[m.group(1).lower()] = m.group(2) == "yes"
    kmj = os.path.join(km_dir, "keymap.json")
    if os.path.isfile(kmj):
        features.update((load_json(kmj).get("config") or {}).get("features") or {})
    enabled = {k for k, v in features.items() if v}
    if "vial" in enabled:
        # vial-qmk builddefs/build_vial.mk turns these on unless the keymap says `= no`
        defaults = {"tap_dance", "combo", "caps_word", "key_override", "repeat_key", "layer_lock", "qmk_settings"}
        enabled |= {f for f in defaults if features.get(f) is not False}
    return enabled


def check_features(kb_dir, rep):
    kb_rules = os.path.join(kb_dir, "rules.mk")
    if os.path.isfile(kb_rules) and re.search(r"^\s*VIAL?_ENABLE\s*=\s*yes", read_text(kb_rules), flags=re.M):
        rep.add("WARN", "VIA_ENABLE/VIAL_ENABLE in keyboard-level rules.mk: every keymap of this board then needs "
                        "VIA/Vial; set it in the keymap's rules.mk")
    for km_dir in sorted(glob.glob(os.path.join(kb_dir, "keymaps", "*"))):
        km = os.path.basename(km_dir)
        enabled = features_enabled(kb_dir, km_dir)
        km_c = os.path.join(km_dir, "keymap.c")
        if os.path.isfile(km_c):
            code = strip_c_comments(read_text(km_c))
            if MEDIA_KEYS.search(code) and "extrakey" not in enabled:
                rep.add("WARN", "keymaps/%s uses media/consumer keycodes but EXTRAKEY is not enabled "
                                "(keyboard.json features.extrakey or EXTRAKEY_ENABLE = yes); they send nothing" % km)
            for name, feat in (("TD(", "tap_dance"), ("COMBO(", "combo")):
                if name in code and feat not in enabled:
                    rep.add("WARN", "keymaps/%s uses %s but %s is not enabled" % (km, name.rstrip("("), feat.upper() + "_ENABLE"))
            for m in re.finditer(r"\b(MT|LT)\s*\(([^()]*?),\s*(KC_\w+)\s*\)", code):
                if SHIFTED_KEYCODES.match(m.group(3)):
                    rep.add("WARN", "keymaps/%s: %s(..., %s): the tap keycode is masked to 8 bits, so the shift is "
                                    "dropped silently; handle it in process_record_user()" % (km, m.group(1), m.group(3)))
        cfg = os.path.join(km_dir, "config.h")
        if os.path.isfile(cfg) and re.search(r"VIAL_KEYBOARD_UID\s*\{\s*(0x0+\s*,\s*){7}0x0+\s*\}", read_text(cfg)):
            rep.add("WARN", "keymaps/%s/config.h: VIAL_KEYBOARD_UID is the all-zero placeholder; generate one with "
                            "python3 util/vial_generate_keyboard_uid.py in vial-qmk" % km)
        if "vial" in enabled and not os.path.isfile(os.path.join(km_dir, "vial.json")):
            rep.add("ERROR", "keymaps/%s enables Vial but has no vial.json" % km)


# ---------------------------------------------------------------- qmk passthrough

def find_kb_in_home(kb_dir, qmk_home):
    """vendor/kb path in qmk_home whose keyboard.json matches this folder's keyboard_name + usb ids."""
    kj = os.path.join(kb_dir, "keyboard.json")
    if not os.path.isfile(kj):
        return None
    mine = load_json(kj)
    key = (mine.get("keyboard_name"), json.dumps(mine.get("usb", {}), sort_keys=True))
    for path in glob.glob(os.path.join(qmk_home, "keyboards", "**", "keyboard.json"), recursive=True):
        try:
            other = load_json(path)
        except ValueError:
            continue
        if (other.get("keyboard_name"), json.dumps(other.get("usb", {}), sort_keys=True)) == key:
            return os.path.relpath(os.path.dirname(path), os.path.join(qmk_home, "keyboards"))
    return None


def git_status(path):
    try:
        return subprocess.run(["git", "-C", path, "status", "--porcelain"], capture_output=True,
                              text=True, check=True).stdout
    except (OSError, subprocess.CalledProcessError):
        return None


def _diff_tree(cmp, prefix=""):
    differs = [os.path.join(prefix, f) for f in cmp.diff_files]
    differs += [os.path.join(prefix, f) + " (only here)" for f in cmp.left_only]
    differs += [os.path.join(prefix, f) + " (only in QMK home)" for f in cmp.right_only]
    for d, sub in cmp.subdirs.items():
        differs.extend(_diff_tree(sub, os.path.join(prefix, d)))
    return differs


def check_qmk_home(kb_dir, qmk_home, kb, rep, run_doctor):
    if shutil.which("qmk") is None:
        rep.add("SKIP", "qmk CLI not on PATH; lint/doctor skipped")
        return
    kb = kb or find_kb_in_home(kb_dir, qmk_home)
    if not kb:
        rep.add("SKIP", "no keyboard in %s matches this keyboard.json (pass --kb vendor/name)" % qmk_home)
        return
    home_kb = os.path.join(qmk_home, "keyboards", kb)
    if not os.path.isdir(home_kb):
        rep.add("ERROR", "%s does not exist; check --kb vendor/name" % home_kb)
        return
    differs = sorted(_diff_tree(filecmp.dircmp(kb_dir, home_kb)))
    if differs:
        rep.add("INFO", "%s differs from this folder in: %s; lint below reads the QMK-home copy" % (
            os.path.relpath(home_kb, os.path.expanduser("~")), ", ".join(differs)))
    env = dict(os.environ, QMK_HOME=qmk_home)
    before = git_status(qmk_home)
    keymaps = [os.path.basename(p) for p in glob.glob(os.path.join(kb_dir, "keymaps", "*"))
               if os.path.isdir(os.path.join(home_kb, "keymaps", os.path.basename(p)))]
    cmds = [["qmk", "lint", "-kb", kb, "-km", k] for k in keymaps] or [["qmk", "lint", "-kb", kb]]
    if run_doctor:
        cmds.append(["qmk", "doctor", "-n"])
    for cmd in cmds:
        proc = subprocess.run(cmd, cwd=qmk_home, env=env, capture_output=True, text=True)
        out = (proc.stdout + proc.stderr).strip().splitlines()
        level = "OK" if proc.returncode == 0 else "WARN"
        rep.add(level, "`%s` exit %d" % (" ".join(cmd), proc.returncode))
        for line in out[-15:]:
            rep.add("INFO", "  | " + line)
    after = git_status(qmk_home)
    if before is not None and before != after:
        rep.add("ERROR", "git status of %s changed while running qmk; inspect it" % qmk_home)
    elif before is not None:
        rep.add("OK", "qmk lint/doctor left %s unchanged (git status identical)" % qmk_home)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("kb_dir", help="keyboard folder (holds keyboard.json and keymaps/)")
    ap.add_argument("--qmk-home", help="QMK or vial-qmk checkout to run `qmk lint`/`qmk doctor -n` against (read-only)")
    ap.add_argument("--kb", help="keyboard path inside --qmk-home (default: matched by keyboard_name + usb ids)")
    ap.add_argument("--no-doctor", action="store_true", help="skip `qmk doctor -n`")
    args = ap.parse_args(argv)
    kb_dir = os.path.abspath(os.path.expanduser(args.kb_dir))
    if not os.path.isdir(os.path.join(kb_dir, "keymaps")) and not glob.glob(os.path.join(kb_dir, "*.json")):
        print("ERROR %s has neither keymaps/ nor keyboard.json: not a QMK keyboard folder" % kb_dir)
        return 2
    rep = Report()
    try:
        run_checks(kb_dir, args, rep)
    except InvalidJSON as e:
        print("ERROR %s" % e)
        return 2
    print("\n".join(rep.lines))
    print("%d error(s)" % rep.errors)
    return 1 if rep.errors else 0


def run_checks(kb_dir, args, rep):
    check_json_placement(kb_dir, rep)
    check_layouts(kb_dir, rep)
    check_removed_apis(kb_dir, rep)
    check_features(kb_dir, rep)
    if args.qmk_home:
        check_qmk_home(kb_dir, os.path.abspath(os.path.expanduser(args.qmk_home)), args.kb, rep, not args.no_doctor)


if __name__ == "__main__":
    sys.exit(main())
