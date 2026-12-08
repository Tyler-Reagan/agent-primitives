#!/bin/bash
# Generates every phase command's harness wrappers, and the README's lifecycle index, from its
# source in commands-source/<phase>.toml.
#   scripts/sync-commands.sh          rewrite the generated files
#   scripts/sync-commands.sh --check  change nothing; exit 1 if a generated file is missing or stale
# Edit commands-source/*.toml, never the generated files. Needs Python 3.11+ (tomllib).

REPO_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
case ${1:-} in
  ""|--check) ;;
  *) echo "Usage: scripts/sync-commands.sh [--check]" >&2; exit 2 ;;
esac
. "$REPO_DIR/scripts/python.sh" || exit 2

exec "$PYTHON" - "$REPO_DIR" "${1:-}" <<'PY'
import json, os, re, sys, tomllib

repo, check = sys.argv[1], sys.argv[2] == "--check"

PHASES = ["spec", "plan", "build", "test", "review", "ship"]
PHASE_NAMES = ["Define", "Plan", "Build", "Verify", "Review", "Ship"]
FIELDS = {"phase": str, "description": str, "argument-hint": str, "skills": list, "plan-mode": bool, "prompt": str}
INDEX_BEGIN, INDEX_END = "<!-- lifecycle-index:begin -->", "<!-- lifecycle-index:end -->"

def load(n):
    src = f"commands-source/{n}.toml"
    path = os.path.join(repo, src)
    if not os.path.isfile(path):
        sys.exit(f"{src} is missing (every phase command has a source in commands-source/)")
    try:
        c = tomllib.load(open(path, "rb"))
    except tomllib.TOMLDecodeError as e:
        sys.exit(f"{src}: invalid TOML: {e}")
    for k, t in FIELDS.items():
        if not isinstance(c.get(k), t):
            sys.exit(f"{src}: needs {k} ({t.__name__})")
    for k in c:
        if k not in FIELDS:
            sys.exit(f"{src}: unknown field '{k}' (fields: {', '.join(FIELDS)})")
    if c["phase"] != PHASE_NAMES[PHASES.index(n)]:
        sys.exit(f"{src}: phase is '{c['phase']}', expected '{PHASE_NAMES[PHASES.index(n)]}'")
    if not c["skills"] or not all(isinstance(s, str) for s in c["skills"]):
        sys.exit(f"{src}: skills must list at least one skill name")
    named = re.findall(r"`([a-z0-9]+(?:-[a-z0-9]+)*)`", c["prompt"])
    for s in c["skills"]:
        if s not in named:
            sys.exit(f"{src}: skills lists '{s}', but the prompt never names it (as `{s}`)")
    if "{{args}}" not in c["prompt"]:
        sys.exit(f"{src}: the prompt never passes the user's arguments ({{{{args}}}})")
    c["prompt"] = c["prompt"].strip("\n")
    return src, c

def yaml_value(v):
    if isinstance(v, bool):
        return str(v).lower()
    return v if re.fullmatch(r"[a-z][a-z0-9-]*", v) else json.dumps(v, ensure_ascii=False)

def md(src, front, body):
    lines = [f"# Generated from {src} by scripts/sync-commands.sh; edit that file, not this one."]
    lines += [f"{k}: {yaml_value(v)}" for k, v in front]
    return "---\n" + "\n".join(lines) + "\n---\n\n" + body + "\n"

def wrappers(n, src, c):
    body = c["prompt"]
    return {
        f".claude/commands/{n}.md": md(src, [
            ("description", c["description"]), ("argument-hint", c["argument-hint"]),
            ("disable-model-invocation", True)], body.replace("{{args}}", "$ARGUMENTS")),
        f".opencode/commands/{n}.md": md(src, [("description", c["description"])]
            + ([("agent", "plan")] if c["plan-mode"] else []), body.replace("{{args}}", "$ARGUMENTS")),
        # Antigravity has no command files: a command is a skill the user runs as /<name>.
        f".antigravity/commands/{n}/SKILL.md": md(src, [
            ("name", n),
            ("description", f"{c['description']}. Arguments: {c['argument-hint']}. Only when the user explicitly asks."),
            ("disable-model-invocation", True)],
            body.replace("{{args}}", f"whatever the user typed after /{n}")),
    }

def index(cmds):
    out = [
        INDEX_BEGIN,
        "<!-- Generated from commands-source/ by scripts/sync-commands.sh; edit those files, not this block. -->",
        "",
        "| Phase | Command | What it does | Skills |",
        "|---|---|---|---|",
    ]
    for n, (src, c) in cmds.items():
        what = re.sub(r"^[A-Za-z]+: ", "", c["description"])
        what = what[0].upper() + what[1:] + (" (in plan mode)" if c["plan-mode"] else "")
        skills = []
        for s in c["skills"]:
            cell = f"[`{s}`](skills/{s}/SKILL.md)"
            if os.path.isfile(os.path.join(repo, ".opencode/commands", f"{s}.md")):
                cell += f" (also `/{s}`)"
            skills.append(cell)
        out.append(f"| {c['phase']} | `/{n} {c['argument-hint']}` | {what} | {', '.join(skills)} |")
    out.append(
        "| Meta | `/check-install` | Read-only: scans local skill folders for duplicate copies, broken symlinks, retired names, and missing `agent-pages/` gitignore | [`check-install`](skills/check-install/SKILL.md) |"
    )
    out += ["", INDEX_END]
    return "\n".join(out)

cmds = {n: load(n) for n in PHASES}
want = {}
for n, (src, c) in cmds.items():
    want.update(wrappers(n, src, c))
readme = open(os.path.join(repo, "README.md"), encoding="utf-8").read()
m = re.search(re.escape(INDEX_BEGIN) + r".*?" + re.escape(INDEX_END), readme, re.S)
if not m:
    sys.exit(f"README.md needs the markers {INDEX_BEGIN} and {INDEX_END} where the lifecycle index goes")
want["README.md"] = readme[:m.start()] + index(cmds) + readme[m.end():]

stale = []
for rel, text in want.items():
    dest = os.path.join(repo, rel)
    have = open(dest, encoding="utf-8").read() if os.path.isfile(dest) else None
    if have == text:
        continue
    if check:
        stale.append(rel)
    else:
        os.makedirs(os.path.dirname(dest) or ".", exist_ok=True)
        open(dest, "w", encoding="utf-8").write(text)
        print(f"wrote {rel}")

for rel in stale:
    print(f"{rel} is out of date with commands-source/ (run scripts/sync-commands.sh)", file=sys.stderr)
sys.exit(1 if stale else 0)
PY
