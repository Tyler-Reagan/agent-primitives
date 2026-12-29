#!/usr/bin/env python3
"""Static checks for a ZMK user config repo, no build needed.

Checks: ZMK era (main vs v0.3) from west.yml, build.yaml and the CI workflow;
board IDs against that era; west.yml pinning and remotes; the CI workflow ref
against the west.yml pin; Studio snippet placement; Kconfig symbols removed on
ZMK main; per-layer binding count against the key count of the shield's
matrix transform / physical layout.

Output lines start with ERROR, WARN, OK, INFO or SKIP.
Exit status: 0 no errors, 1 at least one ERROR, 2 not a ZMK config repo or
unreadable YAML.
"""

import argparse
import glob
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import zmkconfig  # noqa: E402

# v0.3 flat board ID -> ZMK main ID (zmk.dev/blog/2025/12/09/zephyr-4-1, as of 2026-12)
LEGACY_BOARDS = {
    "nice_nano": "nice_nano@1.0.0//zmk",
    "nice_nano_v2": "nice_nano//zmk",
    "nrfmicro_11": "nrfmicro@1.1.0/nrf52840/zmk",
    "nrfmicro_11_flipped": "nrfmicro@1.1.0/nrf52840/flipped_zmk",
    "nrfmicro_13": "nrfmicro/nrf52840/zmk",
    "nrfmicro_13_52833": "nrfmicro/nrf52833/zmk",
    "mikoto": "mikoto//zmk",
    "seeeduino_xiao_ble": "xiao_ble//zmk",
    "seeeduino_xiao_rp2040": "xiao_rp2040//zmk",
    "bt60_v1": "bt60@1.0.0//zmk",
    "bt60_v2": "bt60@2.0.0//zmk",
    "bt60_hs": "bt60_hs//zmk",
    "planck_rev6": "planck//zmk",
    "bdn9_rev2": "bdn9//zmk",
    "ferris_rev02": "ferris//zmk",
    "corneish_zen_v2_left": "corneish_zen_left//zmk",
    "corneish_zen_v2_right": "corneish_zen_right//zmk",
    "corneish_zen_v1_left": "corneish_zen_left@1//zmk",
    "corneish_zen_v1_right": "corneish_zen_right@1//zmk",
}

# Kconfig symbols removed or moved to devicetree by the Zephyr 4.1 update (ZMK main)
REMOVED_ON_MAIN = {
    "CONFIG_NFCT_PINS_AS_GPIOS": "removed; use `&uicr { nfct-pins-as-gpios; };` in devicetree",
    "CONFIG_WS2812_STRIP": "removed; delete it (SPI is enabled automatically)",
    "BOARD_ENABLE_DCDC": "moved to devicetree (&reg0 / &reg1)",
}


class Report:
    def __init__(self):
        self.lines, self.errors = [], 0

    def add(self, level, msg):
        if level == "ERROR":
            self.errors += 1
        self.lines.append("%-5s %s" % (level, msg))


# ------------------------------------------------------------------ devicetree

def strip_c_comments(text):
    text = re.sub(r"/\*.*?\*/", " ", text, flags=re.S)
    return re.sub(r"//[^\n]*", "", text)


def object_defines(text):
    """Simple object-like #define NAME value (no function-like macros)."""
    out = {}
    for m in re.finditer(r"^[ \t]*#define[ \t]+([A-Za-z_]\w*)[ \t]+([^\n]+)$", text, flags=re.M):
        out[m.group(1)] = m.group(2).strip()
    return out


def expand(tokens, defines, depth=0):
    out = []
    for tok in tokens:
        if tok in defines and depth < 8:
            out.extend(expand(defines[tok].split(), defines, depth + 1))
        else:
            out.append(tok)
    return out


# most parameters each ZMK behavior takes; custom ones come from #binding-cells, else 2
BEHAVIOR_PARAMS = dict.fromkeys(
    "trans none caps_word key_repeat gresc reset sys_reset bootloader studio_unlock".split(), 0)
BEHAVIOR_PARAMS.update(dict.fromkeys("kp mo to tog sk sl kt out ext_power rgb_ug mkp mmv msc".split(), 1))


def has_stray_token(tokens, params):
    """True when a token is not a parameter of the preceding behavior (likely an #included macro)."""
    left = depth = 0
    behavior = None
    for tok in tokens:
        inside, depth = depth > 0, depth + tok.count("(") - tok.count(")")
        if inside:
            continue  # rest of a spaced-out call such as RGB_COLOR_HSB(1, 2, 3)
        if tok.startswith("&"):
            behavior = tok[1:]
            left = params.get(behavior, 2)
            continue
        if left <= 0:
            return True
        left -= 1
        # &bt and &bl take a second parameter only after these commands
        if behavior in ("bt", "bl") and tok not in ("BT_SEL", "BT_DISC", "BL_SET"):
            left = 0
    return False


def _block_after(text, start):
    """Return the text between the '{' at/after start and its matching '}'."""
    i = text.index("{", start)
    depth = 0
    for j in range(i, len(text)):
        if text[j] == "{":
            depth += 1
        elif text[j] == "}":
            depth -= 1
            if depth == 0:
                return text[i + 1:j]
    return text[i + 1:]


def keymap_layers(path):
    """[(layer_name, binding_count or None)] for the zmk,keymap node."""
    text = strip_c_comments(zmkconfig.read_text(path))
    defines = object_defines(text)
    # function-like macros defined in the file (or ZMK_* helpers) may expand to several bindings
    fn_macros = set(re.findall(r"^[ \t]*#define[ \t]+([A-Za-z_]\w*)\(", text, flags=re.M))
    fn_macros |= set(re.findall(r"\b(ZMK_[A-Z_]+)\(", text))
    params = dict(BEHAVIOR_PARAMS)
    for bm in re.finditer(r"([A-Za-z_]\w*)\s*:[^{};]*\{[^{}]*?#binding-cells\s*=\s*<\s*(\d+)", text):
        params[bm.group(1)] = int(bm.group(2))
    m = re.search(r'compatible\s*=\s*"zmk,keymap"\s*;', text)
    if not m:
        return []
    body = _block_after(text, text.rfind("{", 0, m.start()))
    layers = []
    for lm in re.finditer(r"([A-Za-z_][\w-]*)\s*\{", body):
        if body[:lm.start()].count("{") != body[:lm.start()].count("}"):
            continue  # nested deeper than a layer
        block = _block_after(body, lm.start())
        bm = re.search(r"(?<![\w-])bindings\s*=\s*<(.*?)>\s*;", block, flags=re.S)
        if not bm:
            layers.append((lm.group(1), None))
            continue
        tokens = expand(bm.group(1).split(), defines)
        if any(t.split("(", 1)[0] in fn_macros for t in tokens if "(" in t):
            layers.append((lm.group(1), None))  # function-like macro: can't count
            continue
        if has_stray_token(tokens, params):
            layers.append((lm.group(1), None))  # unresolved macro: can't count
            continue
        layers.append((lm.group(1), sum(1 for t in tokens if t.startswith("&"))))
    return layers


def layout_key_counts(paths):
    """{count: [source]} from zmk,matrix-transform maps and zmk,physical-layout keys."""
    counts = {}
    for path in paths:
        text = strip_c_comments(zmkconfig.read_text(path))
        for m in re.finditer(r'compatible\s*=\s*"zmk,matrix-transform"', text):
            block = _block_after(text, text.rfind("{", 0, m.start()))
            mm = re.search(r"\bmap\s*=\s*<(.*?)>", block, flags=re.S)
            if mm:
                counts.setdefault(len(re.findall(r"\bRC\s*\(", mm.group(1))), []).append(
                    "matrix-transform in %s" % path)
        for m in re.finditer(r'compatible\s*=\s*"zmk,physical-layout"', text):
            block = _block_after(text, text.rfind("{", 0, m.start()))
            n = len(re.findall(r"&key_physical_attrs\b", block))
            if n:
                counts.setdefault(n, []).append("physical-layout in %s" % path)
    return counts


def shield_dirs(name, roots):
    found = []
    for root in roots:
        for pattern in ("boards/shields/%s" % name, "*/boards/shields/%s" % name,
                        "zmk/app/boards/shields/%s" % name):
            found.extend(d for d in glob.glob(os.path.join(root, pattern)) if os.path.isdir(d))
    return found


def cached_workspace(west_path):
    ws, _ = zmkconfig.workspace_for(west_path)
    return ws if os.path.isdir(os.path.join(ws, ".west")) else None


# ------------------------------------------------------------------ checks

def check_version(repo, rep):
    info = zmkconfig.detect_version(repo)
    for r in info["reasons"]:
        rep.add("INFO", r)
    if info["conflict"]:
        if len({era for _, era in info["signals"]}) > 1:
            rep.add("ERROR", "version signals disagree (%s); see references/version-state.md"
                    % ", ".join("%s says %s" % s for s in info["signals"]))
        if len({zmkconfig.board_era(str(t["board"])) for t in info["targets"]}) > 1:
            rep.add("ERROR", "build.yaml mixes flat (v0.3) and qualified (main) board IDs")
    rep.add("OK" if info["version"] != "unknown" else "WARN", "ZMK era: %s%s" % (
        info["version"], " (from the strongest signal)" if info["conflict"] else ""))
    return info


def check_boards(info, rep):
    era = info["version"]
    for t in info["targets"]:
        board = str(t["board"])
        base = board.split("/")[0].split("@")[0]
        if era == "main":
            if "/" not in board and "@" not in board:
                hint = LEGACY_BOARDS.get(board)
                rep.add("ERROR", "target %s: flat board ID '%s' on ZMK main%s" % (
                    t["artifact"], board, "; use '%s'" % hint if hint else "; add the //zmk variant"))
            elif not board.split("/")[-1].endswith("zmk"):
                rep.add("WARN", "target %s: board '%s' has no zmk variant; CI fails 'Missing ZMK Compat' "
                                "when the board has one (use %s//zmk or <board>/<soc>/zmk)" % (t["artifact"], board, base))
            else:
                rep.add("OK", "target %s: board %s" % (t["artifact"], board))
        elif era == "v0.3":
            if "/" in board or "@" in board:
                rep.add("ERROR", "target %s: qualified board '%s' on ZMK v0.3 ('Invalid BOARD'); use the flat ID" % (
                    t["artifact"], board))
            else:
                rep.add("OK", "target %s: board %s" % (t["artifact"], board))


def check_west(repo, info, rep):
    west = zmkconfig.read_west(repo)
    declared = {r.get("name") for r in west["remotes"] if isinstance(r, dict)}
    default_remote = (west.get("defaults") or {}).get("remote")
    for proj in west["projects"]:
        if not isinstance(proj, dict):
            continue
        name = proj.get("name")
        remote = proj.get("remote") or default_remote
        if not proj.get("url") and remote not in declared:
            rep.add("ERROR", "west.yml project %s: remote '%s' is not declared under remotes:" % (name, remote))
        rev, source = zmkconfig.project_revision(west, proj)
        if source != "own":
            rep.add("WARN", "west.yml project %s: no revision: of its own, so it resolves to '%s' (%s)" % (
                name, rev, "from defaults:" if source == "defaults" else "west's built-in default"))
        if zmkconfig.SHA_RE.match(rev):
            if len(rev) < 40:
                rep.add("INFO", "west.yml project %s: short SHA %s; a full 40-char SHA cannot become ambiguous" % (name, rev))
            else:
                rep.add("OK", "west.yml project %s pinned to %s" % (name, rev[:12]))
        elif name == "zmk" and zmkconfig.RELEASE_RE.match(rev):
            rep.add("OK", "west.yml zmk pinned to release %s" % rev)
        elif zmkconfig.RELEASE_RE.match(rev):
            rep.add("OK", "west.yml project %s pinned to tag/branch %s" % (name, rev))
        else:
            rep.add("WARN", "west.yml project %s: revision '%s' is a branch name; upstream pushes change your build. "
                            "Pin a SHA with a dated comment" % (name, rev))
        if name == "zmk" and proj.get("import") is None:
            rep.add("ERROR", "west.yml project zmk has no `import: app/west.yml`; Zephyr and modules won't be fetched")
    if not (west.get("self") or {}).get("path"):
        rep.add("WARN", "west.yml has no `self: path: config`")


def check_workflow(repo, info, rep):
    refs = zmkconfig.workflow_refs(repo)
    if not refs:
        rep.add("SKIP", "no .github/workflows file calls zmkfirmware/zmk build-user-config.yml")
        return
    rev = info["revision"]
    for name, ref in refs:
        if not rev:
            rep.add("SKIP", "%s uses build-user-config.yml@%s; west.yml has no zmk pin to compare" % (name, ref))
        elif ref != rev:
            if ref == "main" and info["version"] == "v0.3":
                rep.add("ERROR", "%s uses build-user-config.yml@main but ZMK is v0.3 ('KeyError: qualifiers'); use @%s" % (name, rev))
            else:
                rep.add("WARN", "%s uses build-user-config.yml@%s but west.yml pins zmk to %s; keep them equal" % (
                    name, ref[:12], rev[:12]))
        else:
            rep.add("OK", "%s workflow ref matches the west.yml zmk pin" % name)


def check_studio(info, rep):
    for t in info["targets"]:
        snippet, shield = str(t.get("snippet") or ""), str(t.get("shield") or "")
        if "studio-rpc" in snippet and re.search(r"_right\b", shield):
            rep.add("WARN", "target %s: Studio snippet on what looks like a peripheral; Studio runs on the central only"
                    % t["artifact"])
        if "CONFIG_ZMK_STUDIO=y" in str(t.get("cmake-args") or "") and "studio-rpc" not in snippet:
            rep.add("INFO", "target %s: CONFIG_ZMK_STUDIO=y without studio-rpc-usb-uart: Studio over BLE only" % t["artifact"])


def check_removed_kconfig(repo, info, rep):
    if info["version"] != "main":
        return
    for path in glob.glob(os.path.join(repo, "**", "*"), recursive=True):
        base = os.path.basename(path)
        if not os.path.isfile(path) or ".git" in path.split(os.sep):
            continue
        if not (base.endswith((".conf", "_defconfig")) or base.startswith("Kconfig")):
            continue
        text = re.sub(r"(?m)^\s*#.*$", "", zmkconfig.read_text(path))
        for sym, fix in REMOVED_ON_MAIN.items():
            if re.search(r"\b(?:CONFIG_)?%s\b" % sym, text):
                rep.add("ERROR", "%s: %s is %s" % (os.path.relpath(path, repo), sym, fix))


def check_keymaps(repo, rep):
    west_path = zmkconfig.find_west_yml(repo)
    roots = [repo]
    ws = cached_workspace(west_path) if west_path else None
    if ws:
        roots.append(ws)
    keymaps = sorted(glob.glob(os.path.join(os.path.dirname(west_path), "*.keymap")))
    if not keymaps:
        rep.add("SKIP", "no .keymap in %s" % os.path.relpath(os.path.dirname(west_path), repo))
    for km in keymaps:
        name = os.path.splitext(os.path.basename(km))[0]
        layers = keymap_layers(km)
        dirs = shield_dirs(name, roots)
        files = [f for d in dirs for f in glob.glob(os.path.join(d, "*.dtsi")) + glob.glob(os.path.join(d, "*.overlay"))]
        counts = layout_key_counts(files)
        if not counts:
            where = "repo" + (" or cached workspace" if ws else " (run zmk_build.py once to fetch modules)")
            rep.add("SKIP", "%s: no matrix-transform/physical-layout for shield '%s' found in %s; binding counts unchecked"
                    % (os.path.basename(km), name, where))
            continue
        valid = sorted(counts)
        rep.add("INFO", "%s: layout key count(s) %s (%s)" % (
            os.path.basename(km), valid, "; ".join(os.path.relpath(s.split(" in ")[1], roots[0]) if s.split(" in ")[1].startswith(repo)
                                                  else s.split(" in ")[1] for c in valid for s in counts[c][:1])))
        for layer, n in layers:
            if n is None:
                rep.add("SKIP", "%s layer %s: bindings use unresolved or function-like macros, or are absent; not counted" % (
                    os.path.basename(km), layer))
            elif n in counts:
                rep.add("OK", "%s layer %s: %d bindings" % (os.path.basename(km), layer, n))
            else:
                rep.add("ERROR", "%s layer %s: %d bindings, layout has %s keys" % (
                    os.path.basename(km), layer, n, " or ".join(map(str, valid))))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("repo", help="path to the ZMK user config repo")
    args = ap.parse_args(argv)
    repo = os.path.abspath(os.path.expanduser(args.repo))
    if not zmkconfig.find_west_yml(repo):
        print("ERROR no config/west.yml under %s: not a ZMK user config repo" % repo)
        return 2
    rep = Report()
    try:
        info = check_version(repo, rep)  # first read of every YAML file
    except zmkconfig.YamlError as err:
        print("ERROR %s" % err)
        return 2
    check_boards(info, rep)
    check_west(repo, info, rep)
    check_workflow(repo, info, rep)
    check_studio(info, rep)
    check_removed_kconfig(repo, info, rep)
    check_keymaps(repo, rep)
    print("\n".join(rep.lines))
    print("%d error(s)" % rep.errors)
    return 1 if rep.errors else 0


if __name__ == "__main__":
    sys.exit(main())
