#!/bin/bash
# Checks the repo's conventions (CONTRIBUTING.md). bash 3.2 and Python 3.11+ (scripts/python.sh).
# SKILLS_DIR overrides the folder whose skills are checked (for testing the checks themselves).

REPO_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
SKILLS_DIR=${SKILLS_DIR:-$REPO_DIR/skills}
cd "$REPO_DIR" || exit 2
. scripts/python.sh || exit 2

ERRORS=0
fail() { printf 'FAIL %s\n' "$*" >&2; ERRORS=$((ERRORS + 1)); }

SPEC_KEYS=" name description license compatibility metadata allowed-tools disable-model-invocation "
PHASE_COMMANDS="ideate spec plan build tidy test review ship"
TOP_FILES=" AGENTS.md CLAUDE.md CONTRIBUTING.md LICENSE README.md package.json plugin.json .gitignore .gitattributes "
# Harness tool names and old paths that skill text must not name (see CONTRIBUTING.md).
TOOL_PATTERN='tools\.opencode|AskUserQuestion|AskQuestion|ask_question|invoke_subagent|browser\.tabs|subagent_type|~/\.opencode/plan|~/\.claude/plans|opencode-page[s]'
OLD_PATH_PATTERN='src/github\.com|opencode-page[s]'

# Prints the front matter as tab-separated records: key<TAB>value, plus "meta<TAB>line" for
# lines nested under metadata and "fm<TAB>end" when the closing --- is found.
front_matter() {
  awk '
    NR == 1 { if ($0 != "---") exit; next }
    $0 == "---" { if (desc_open) print "description\t" desc; print "fm\tend"; exit }
    desc_open && /^[ \t]+/ { line = $0; sub(/^[ \t]+/, "", line); desc = (desc == "" ? line : desc " " line); next }
    desc_open { print "description\t" desc; desc_open = 0 }
    /^[A-Za-z0-9_\/-]+:/ {
      key = $0; sub(/:.*/, "", key)
      val = $0; sub(/^[^:]*:[ \t]*/, "", val)
      top = key
      if (key == "description" && (val == "" || val ~ /^[>|][+-]?$/)) { desc_open = 1; desc = ""; next }
      print key "\t" val
      next
    }
    /^[ \t]+/ && top == "metadata" { line = $0; sub(/^[ \t]+/, "", line); print "meta\t" line }
  ' "$1"
}

unquote() { local v=$1; v=${v#\"}; v=${v%\"}; v=${v#\'}; v=${v%\'}; printf '%s' "$v"; }

n_skills=0
for skill_md in "$SKILLS_DIR"/*/SKILL.md; do
  [ -f "$skill_md" ] || continue
  n_skills=$((n_skills + 1))
  dir=${skill_md%/SKILL.md}; folder=${dir##*/}
  where="skills/$folder/SKILL.md"
  fm=$(front_matter "$skill_md")
  if ! printf '%s\n' "$fm" | grep -q $'^fm\tend$'; then
    fail "$where: missing front matter (--- … --- at the top)"
    continue
  fi
  name=$(unquote "$(printf '%s\n' "$fm" | awk -F'\t' '$1 == "name" { print $2; exit }')")
  desc=$(unquote "$(printf '%s\n' "$fm" | awk -F'\t' '$1 == "description" { sub(/^description\t/, ""); print; exit }')")
  dmi=$(printf '%s\n' "$fm" | awk -F'\t' '$1 == "disable-model-invocation" { print $2; exit }')
  has_dmi=$(printf '%s\n' "$fm" | awk -F'\t' '$1 == "disable-model-invocation" { print "yes"; exit }')

  if [ -z "$name" ]; then
    fail "$where: missing name"
  else
    [ "$name" = "$folder" ] || fail "$where: name '$name' doesn't match the folder '$folder'"
    printf '%s' "$name" | grep -Eq '^[a-z0-9]+(-[a-z0-9]+)*$' || fail "$where: name '$name' isn't lowercase-hyphen (^[a-z0-9]+(-[a-z0-9]+)*\$)"
    [ ${#name} -le 64 ] || fail "$where: name is ${#name} characters (max 64)"
  fi

  if [ -z "$desc" ]; then
    fail "$where: missing description"
  else
    [ ${#desc} -le 1024 ] || fail "$where: description is ${#desc} characters (max 1024)"
    case $desc in *"Use when"*) ;; *) fail "$where: description has no \"Use when\" trigger" ;; esac
  fi

  for key in $(printf '%s\n' "$fm" | awk -F'\t' '$1 != "meta" && $1 != "fm" { print $1 }'); do
    case $SPEC_KEYS in *" $key "*) ;; *) fail "$where: top-level key '$key' isn't allowed (spec keys plus disable-model-invocation; put the rest under metadata)" ;; esac
  done

  if [ -n "$has_dmi" ]; then
    [ "$dmi" = true ] || fail "$where: disable-model-invocation must be true when present (is '$dmi')"
    printf '%s\n' "$fm" | grep -Eq $'^meta\topencode/autoinvoke:[ \t]*false[ \t]*$' ||
      fail "$where: disable-model-invocation without metadata opencode/autoinvoke: false"
    case $desc in *"Only when the user explicitly asks"*) ;; *) fail "$where: disable-model-invocation without \"Only when the user explicitly asks.\" in the description" ;; esac
  fi
done
[ $n_skills -gt 0 ] || fail "no skills found in $SKILLS_DIR"

# The awk reader above is lenient; installers (npx skills) parse YAML strictly and skip a skill that
# fails, e.g. an unquoted ": " inside a description.
if command -v ruby >/dev/null 2>&1; then
  while IFS= read -r hit; do
    [ -n "$hit" ] && fail "skills/${hit#"$SKILLS_DIR"/}"
  done <<EOF
$(ruby -ryaml -e '
ARGV.each do |f|
  next unless File.file?(f)
  m = File.read(f).match(/\A---\n(.*?)\n---[ \t]*$/m) or next
  begin
    YAML.safe_load(m[1]).is_a?(Hash) or puts "#{f}: front matter is not a YAML mapping"
  rescue Psych::Exception => e
    puts "#{f}: front matter is not valid YAML (#{e.message.sub(/\A\(<unknown>\): /, "")}); quote a value that contains \": \""
  end
end' "$SKILLS_DIR"/*/SKILL.md)
EOF
else
  printf 'note: ruby not found, so front matter was not parsed as strict YAML\n' >&2
fi

# Tool names in skill text, outside the places CONTRIBUTING allows them.
while IFS= read -r hit; do
  [ -n "$hit" ] || continue
  case $hit in
    */check-install/references/*|*/check-install/scripts/*) continue ;;
  esac
  fail "harness tool name in skill text: ${hit#"$SKILLS_DIR"/}"
done <<EOF
$(grep -rnE "$TOOL_PATTERN" "$SKILLS_DIR" 2>/dev/null)
EOF

# Skills and phase commands describe goals in plain English, not capability labels or per-harness references.
for d in "$SKILLS_DIR"/*/references/harness; do
  [ -d "$d" ] && fail "${d#"$SKILLS_DIR"/}: skills have no references/harness"
done

# OpenCode makes a skill /name only through a wrapper; each one points at a real skill.
for f in .opencode/commands/*.md; do
  [ -f "$f" ] || continue
  n=${f##*/}; n=${n%.md}
  front_matter "$f" | grep -q $'^description\t.' || fail "$f: missing description"
  case " $PHASE_COMMANDS " in *" $n "*) continue ;; esac
  [ -f "$REPO_DIR/skills/$n/SKILL.md" ] || fail "$f: neither a phase command ($PHASE_COMMANDS) nor a wrapper of a skill in skills/"
done
# Claude Code runs a skill over a same-name .claude/commands file, so such a wrapper never runs.
for f in .claude/commands/*.md; do
  [ -f "$f" ] || continue
  n=${f##*/}; n=${n%.md}
  [ -d "$REPO_DIR/skills/$n" ] && fail "$f: shadowed by skills/$n in Claude Code; remove it"
  fm=$(front_matter "$f")
  printf '%s\n' "$fm" | grep -q $'^description\t.' || fail "$f: missing description"
  printf '%s\n' "$fm" | grep -Eq $'^disable-model-invocation\ttrue[ \t]*$' ||
    fail "$f: missing disable-model-invocation: true (commands carry the opt-out)"
done

# Phase commands: one source in commands-source/, and wrappers generated from it in each harness.
for f in commands-source/*; do
  [ -e "$f" ] || continue
  n=${f##*/}; n=${n%.toml}
  case " $PHASE_COMMANDS " in *" $n "*) [ "$f" = "commands-source/$n.toml" ] && continue ;; esac
  fail "$f: commands-source/ holds only the phase command sources ($PHASE_COMMANDS, as <phase>.toml)"
done
sync_out=$(bash scripts/sync-commands.sh --check 2>&1) || fail "phase commands:"$'\n'"$sync_out"
sync_refs_out=$(bash scripts/sync-references.sh --check 2>&1) || fail "shared references:"$'\n'"$sync_refs_out"
for n in $PHASE_COMMANDS; do
  for f in commands-source/$n.toml .claude/commands/$n.md .opencode/commands/$n.md .antigravity/commands/$n/SKILL.md; do
    [ -f "$f" ] || fail "phase command $f is missing (each phase command needs a source in commands-source/ and wrappers in .claude, .opencode and .antigravity)"
  done
done

# Validate phase-command skill references, manifest paths, and status.py skill list.
while IFS= read -r msg; do
  [ -n "$msg" ] && fail "$msg"
done <<EOF
$("$PYTHON" - "$REPO_DIR" "$SKILLS_DIR" "$PHASE_COMMANDS" <<'PY'
import ast, json, os, re, sys, tomllib
repo, skills_dir, phases = sys.argv[1], sys.argv[2], sys.argv[3].split()

def opted_out(skill_md):
    m = re.match(r"---\n(.*?)\n---", open(skill_md, encoding="utf-8").read(), re.S)
    return bool(m and re.search(r"^disable-model-invocation:", m.group(1), re.M))

for n in phases:
    src = f"commands-source/{n}.toml"
    try:
        c = tomllib.load(open(os.path.join(repo, src), "rb"))
    except (OSError, tomllib.TOMLDecodeError):
        continue
    listed = c.get("skills") or []
    for s in listed:
        md = os.path.join(skills_dir, s, "SKILL.md")
        if not os.path.isfile(md):
            print(f"{src}: lists skill '{s}', which isn't in skills/")
        elif opted_out(md):
            print(f"{src}: lists skill '{s}', which has disable-model-invocation (Claude Code can't load it from a command)")
    for s in sorted(set(re.findall(r"`([a-z0-9]+(?:-[a-z0-9]+)*)`", c.get("prompt", "")))):
        if os.path.isfile(os.path.join(skills_dir, s, "SKILL.md")) and s not in listed:
            print(f"{src}: the prompt names skill '{s}', but skills doesn't list it")

# Keep root commands/ absent so Claude Code, Cursor, and Antigravity do not scan or warn on it.
if os.path.exists(os.path.join(repo, "commands")):
    print("commands/ at the repo root: plugin loaders scan or warn on it by default; keep command sources in commands-source/")

# Verify paths declared in plugin manifests exist and contain no duplicate primitive names.
for manifest_rel in (
    ".claude-plugin/plugin.json",
    ".antigravity-plugin/plugin.json",
    ".cursor-plugin/plugin.json",
):
    mpath = os.path.join(repo, manifest_rel)
    if not os.path.isfile(mpath):
        continue
    m = json.load(open(mpath, encoding="utf-8"))
    for key in ("skills", "commands", "agents"):
        val = m.get(key)
        if val is None:
            continue
        paths = [val] if isinstance(val, str) else val
        seen = {}
        for p in paths:
            clean = os.path.normpath(p[2:] if p.startswith("./") else p)
            full = os.path.join(repo, clean)
            if not os.path.exists(full):
                print(f"{manifest_rel}: {key} lists '{p}', which doesn't exist")
                continue
            for e in sorted(os.listdir(full)):
                ep = os.path.join(full, e)
                if key == "skills" and os.path.isfile(os.path.join(ep, "SKILL.md")):
                    name = e
                elif key in ("commands", "agents") and e.endswith(".md") and os.path.isfile(ep):
                    name = e[:-3]
                else:
                    continue
                if name in seen:
                    print(f"{manifest_rel} loads {key} '{name}' twice: {seen[name]} and {clean}/{e}")
                seen[name] = f"{clean}/{e}"

# package.json is the OpenCode plugin: its entry must exist, and its files must ship what the entry reads.
pkg_path = os.path.join(repo, "package.json")
if os.path.isfile(pkg_path):
    try:
        pkg = json.load(open(pkg_path, encoding="utf-8"))
    except json.JSONDecodeError:
        pkg = None
    if isinstance(pkg, dict):
        exports = pkg.get("exports")
        entry = exports.get(".") if isinstance(exports, dict) else None
        if not isinstance(entry, str):
            print("package.json: exports['.'] (the OpenCode plugin entry) is missing")
        elif not os.path.isfile(os.path.join(repo, os.path.normpath(entry))):
            print(f"package.json: exports['.'] is {entry}, which doesn't exist")
        files = pkg.get("files") or []
        for need in ("skills", "agents", ".opencode/commands"):
            if need not in files:
                print(f"package.json: files doesn't list '{need}' (the plugin reads it)")

agents_dir = os.path.join(repo, "agents")
if os.path.isdir(agents_dir):
    for fname in sorted(os.listdir(agents_dir)):
        fpath = os.path.join(agents_dir, fname)
        if not fname.endswith(".md") or not os.path.isfile(fpath):
            continue
        text = open(fpath, encoding="utf-8").read()
        m = re.match(r"---\n(.*?)\n---", text, re.S)
        if not m:
            print(f"agents/{fname}: missing front matter (--- ... ---)")
            continue
        nm = re.search(r"^name:\s*(.+)$", m.group(1), re.M)
        dm = re.search(r"^description:\s*(.+)$", m.group(1), re.M)
        if not nm or nm.group(1).strip().strip('"').strip("'") != fname[:-3]:
            print(f"agents/{fname}: name must match filename '{fname[:-3]}'")
        if not dm or not dm.group(1).strip():
            print(f"agents/{fname}: missing description")
    sicko_src = os.path.join(agents_dir, "comment-sicko.md")
    sicko_ref = os.path.join(skills_dir, "no-comments", "references", "comment-sicko.md")
    if os.path.isfile(sicko_src):
        if not os.path.isfile(sicko_ref):
            print("skills/no-comments/references/comment-sicko.md is missing (copy from agents/comment-sicko.md)")
        elif open(sicko_src, encoding="utf-8").read() != open(sicko_ref, encoding="utf-8").read():
            print("skills/no-comments/references/comment-sicko.md is out of date with agents/comment-sicko.md")

# Keep check-install's OUR_SKILLS in sync with skills/.
skills = sorted(e for e in os.listdir(skills_dir) if os.path.isfile(os.path.join(skills_dir, e, "SKILL.md")))
status_py = os.path.join(repo, "skills/check-install/scripts/status.py")
if os.path.isfile(status_py):
    tree = ast.parse(open(status_py, encoding="utf-8").read())
    for node in tree.body:
        if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "OUR_SKILLS" for t in node.targets):
            have = sorted(ast.literal_eval(node.value))
            if have != skills:
                print(f"skills/check-install/scripts/status.py OUR_SKILLS is {have}; the repo has {skills}")
PY
)
EOF

# Claude Code reserves /ship and replaces /verify and /simplify; a phase command name would collide.
for dir in "$SKILLS_DIR"/*/; do
  [ -d "$dir" ] || continue
  n=${dir%/}; n=${n##*/}
  case " ship verify simplify $PHASE_COMMANDS " in
    *" $n "*) fail "skills/$n: the name collides with a reserved or phase command (ship verify simplify $PHASE_COMMANDS); rename it" ;;
  esac
done

for dir in "$SKILLS_DIR"/*/; do
  [ -d "$dir" ] || continue
  n=${dir%/}; n=${n##*/}
  grep -qF "\`$n\`" README.md || fail "README.md doesn't list skill '$n' (as \`$n\`)"
done
for n in $PHASE_COMMANDS; do
  grep -qF "\`/$n" README.md || fail "README.md doesn't list phase command /$n (as \`/$n …\`)"
done

if [ -f "$SKILLS_DIR/magus/SKILL.md" ]; then
  for dir in "$SKILLS_DIR"/*/; do
    [ -d "$dir" ] || continue
    n=${dir%/}; n=${n##*/}
    case " magus check-install " in *" $n "*) continue ;; esac
    grep -qF "\`$n\`" "$SKILLS_DIR/magus/SKILL.md" || fail "skills/magus/SKILL.md doesn't route skill '$n' (as \`$n\`)"
  done
fi

principles_out=$("$PYTHON" - "$REPO_DIR" "$SKILLS_DIR" <<'PY'
import glob, os, re, sys
repo, skills_dir = sys.argv[1], sys.argv[2]
magus = os.path.join(skills_dir, "magus", "SKILL.md")
pdir = os.path.join(skills_dir, "magus", "references", "principles")
if os.path.isfile(magus):
    text = open(magus, encoding="utf-8").read()
    section = re.search(r"^## Principles\n(.*?)(?=^## |\Z)", text, re.M | re.S)
    rows = re.findall(r"^\| ([^|\n]+?) \| [^|\n]+? \| \x60(references/principles/[^\x60/]+\.md)\x60 \|$",
                      section.group(1) if section else "", re.M)
    if not rows:
        print("skills/magus/SKILL.md: no principles in its ## Principles table (| name | condition | \x60references/principles/<file>.md\x60 |)")
    index = {name for name, _ in rows}
    for name, f in rows:
        if not os.path.isfile(os.path.join(skills_dir, "magus", f)):
            print(f"skills/magus/SKILL.md: principle '{name}' points to {f}, which doesn't exist")
    listed = {os.path.basename(f) for _, f in rows}
    for path in sorted(glob.glob(os.path.join(pdir, "*.md"))):
        e = os.path.basename(path)
        if e == "LICENSE.md":
            continue
        if e not in listed:
            print(f"skills/magus/references/principles/{e}: not listed in the magus Principles index")
        if "Lauren Tan" not in open(path, encoding="utf-8").read():
            print(f"skills/magus/references/principles/{e}: missing the pstack attribution (Lauren Tan)")
    sources = [("skills/magus/SKILL.md", magus)]
    sources += [(os.path.relpath(p, repo), p) for p in sorted(glob.glob(os.path.join(repo, "commands-source", "*.toml")))]
    for rel, path in sources:
        for m in re.finditer(r"Principles:[ \t]*([^.\n]+)", open(path, encoding="utf-8").read()):
            for name in (n.strip() for n in m.group(1).split(";")):
                if name not in index and name != "none":
                    print(f"{rel}: cites principle '{name}', which isn't in the magus Principles index")
PY
)
principles_rc=$?
if [ "$principles_rc" -ne 0 ]; then
  fail "principles check failed to run (exit $principles_rc)"
else
  while IFS= read -r msg; do
    [ -n "$msg" ] && fail "$msg"
  done <<EOF
$principles_out
EOF
fi

versions=""
for f in package.json plugin.json .antigravity-plugin/*.json .claude-plugin/*.json .cursor-plugin/*.json; do
  [ -f "$f" ] || { fail "manifest $f is missing"; continue; }
  if ! "$PYTHON" -m json.tool "$f" >/dev/null 2>&1; then
    fail "$f isn't valid JSON"
    continue
  fi
  for v in $("$PYTHON" -c '
import json, sys
def walk(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == "version": print(v)
            walk(v)
    elif isinstance(o, list):
        for v in o: walk(v)
walk(json.load(open(sys.argv[1])))' "$f"); do
    versions="$versions$f $v"$'\n'
  done
done
n_versions=$(printf '%s' "$versions" | awk 'NF { print $2 }' | sort -u | grep -c .)
if [ "$n_versions" -gt 1 ]; then
  fail "manifest versions differ:"$'\n'"$(printf '%s' "$versions" | sed 's/^/       /')"
elif [ "$n_versions" = 0 ]; then
  fail "no version field in any manifest"
fi

while IFS= read -r hit; do
  [ -n "$hit" ] && fail "old path: $hit"
done <<EOF
$(grep -rnE "$OLD_PATH_PATTERN" README.md AGENTS.md CONTRIBUTING.md docs skills scripts commands-source .claude .opencode .antigravity 2>/dev/null)
EOF

for f in * .[!.]*; do
  [ -e "$f" ] || [ -L "$f" ] || continue
  [ -d "$f" ] && [ ! -L "$f" ] && continue
  git check-ignore -q "$f" 2>/dev/null && continue
  case $TOP_FILES in *" $f "*) ;; *) fail "top-level file '$f' isn't in the allowed set:$TOP_FILES" ;; esac
done

if [ $ERRORS -gt 0 ]; then
  printf '%d problem(s).\n' "$ERRORS" >&2
  exit 1
fi
printf 'ok: %d skills, phase commands (sources and wrappers in sync), shared references, wrappers, README, magus routing and principles, manifests, paths, top level\n' "$n_skills"
