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
PHASE_COMMANDS="spec plan build test review ship"
TOP_FILES=" AGENTS.md CLAUDE.md CONTRIBUTING.md LICENSE README.md plugin.json .gitignore .gitattributes "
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

# Tool names in skill text, outside the places CONTRIBUTING allows them.
while IFS= read -r hit; do
  [ -n "$hit" ] || continue
  case $hit in
    */setup-agent-primitives/*) continue ;;
  esac
  fail "harness tool name in skill text: ${hit#"$SKILLS_DIR"/}"
done <<EOF
$(grep -rnE "$TOOL_PATTERN" "$SKILLS_DIR" 2>/dev/null)
EOF

# Skills and phase commands name intents, not capability labels, the agent-primitives rule, or
# per-harness references (see CONTRIBUTING.md). setup-agent-primitives goes with #8.
CAPABILITY_PATTERN='`(ask-user|explore-readonly|fresh-builder|plan-mode|plan-dir|pages-dir|show-page|goal-loop|session-title)`|<(plan|pages)-dir>|agent-primitives rule'
while IFS= read -r hit; do
  [ -n "$hit" ] || continue
  case $hit in */setup-agent-primitives/*) continue ;; esac
  fail "capability label or rule in skill text: ${hit#"$SKILLS_DIR"/}"
done <<EOF
$(grep -rnE "$CAPABILITY_PATTERN" "$SKILLS_DIR" commands-source 2>/dev/null)
EOF
for d in "$SKILLS_DIR"/*/references/harness; do
  [ -d "$d" ] && fail "${d#"$SKILLS_DIR"/}: skills have no references/harness (put harness mechanics in research/)"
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
for n in $PHASE_COMMANDS; do
  for f in commands-source/$n.toml .claude/commands/$n.md .opencode/commands/$n.md .antigravity/commands/$n/SKILL.md; do
    [ -f "$f" ] || fail "phase command $f is missing (each phase command needs a source in commands-source/ and wrappers in .claude, .opencode and .antigravity)"
  done
done

# The skills each command lists, and what each harness loads from this repo (harness-paths.json).
while IFS= read -r msg; do
  [ -n "$msg" ] && fail "$msg"
done <<EOF
$("$PYTHON" - "$REPO_DIR" "$SKILLS_DIR" "$PHASE_COMMANDS" <<'PY'
import json, os, re, sys, tomllib
repo, skills_dir, phases = sys.argv[1], sys.argv[2], sys.argv[3].split()

def opted_out(skill_md):
    m = re.match(r"---\n(.*?)\n---", open(skill_md, encoding="utf-8").read(), re.S)
    return bool(m and re.search(r"^disable-model-invocation:", m.group(1), re.M))

# A phase command lists the skills it invokes: each exists, stays model-invocable, and is the only
# skill its prompt names.
for n in phases:
    src = f"commands-source/{n}.toml"
    try:
        c = tomllib.load(open(os.path.join(repo, src), "rb"))
    except (OSError, tomllib.TOMLDecodeError):
        continue  # sync-commands.sh --check reports it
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

# No harness loads two primitives with the same name from this repo.
data = json.load(open(os.path.join(repo, "skills/setup-agent-primitives/references/harness-paths.json")))

def items(folder, kind):
    """(name, path) of each primitive in folder, per the kind's layout."""
    path = os.path.join(repo, folder)
    if not os.path.isdir(path):
        return []
    out = []
    for e in sorted(os.listdir(path)):
        p = os.path.join(path, e)
        if kind.get("layout", "folder") == "folder":
            if os.path.isfile(os.path.join(p, "SKILL.md")):
                out.append((e, os.path.join(folder, e)))
        elif os.path.isfile(p) and os.path.splitext(e)[1] in kind.get("ext", []):
            out.append((os.path.splitext(e)[0], os.path.join(folder, e)))
    return out

def clean(p):
    return os.path.normpath(p.removeprefix("./"))

def report(label, loaded, shared):
    seen = {}
    for kind, name, path in loaded:
        key = name if shared else (kind, name)
        real = os.path.realpath(os.path.join(repo, path))
        if key in seen and seen[key][1] != real:
            print(f"{label} loads '{name}' twice: {seen[key][0]} and {path}")
        seen.setdefault(key, (path, real))

for h, d in data["harnesses"].items():
    plugin = d.get("plugin")
    if plugin:
        manifest_path = next((m for m in plugin["manifests"] if os.path.isfile(os.path.join(repo, m))), None)
        manifest = json.load(open(os.path.join(repo, manifest_path))) if manifest_path else {}
        loaded = []
        for kind_name, kind in plugin["kinds"].items():
            folders = [kind["default"]]
            listed = manifest.get(kind.get("key", ""), None)
            if listed is not None:
                listed = [listed] if isinstance(listed, str) else listed
                listed = [clean(x) for x in listed]
                for x in listed:
                    if not os.path.exists(os.path.join(repo, x)):
                        print(f"{manifest_path}: {kind['key']} lists {x}, which doesn't exist")
                folders = listed if kind.get("manifest") == "replace" else folders + listed
            elif os.path.exists(os.path.join(repo, kind["default"])) and kind["default"] not in data["root_paths_in_use"]:
                print(f"{kind['default']}/ at the repo root: the {d['label']} plugin loads it by default as {kind_name}s; rename it or point {manifest_path or 'the manifest'} elsewhere")
            if listed is not None and kind.get("manifest") == "replace" and os.path.exists(os.path.join(repo, kind["default"])) \
                    and kind["default"] not in listed and kind["default"] not in data["root_paths_in_use"]:
                print(f"{kind['default']}/ at the repo root: the {d['label']} plugin ignores it and warns, because {manifest_path} sets {kind['key']}; rename it")
            for f in dict.fromkeys(folders):
                loaded += [(kind_name, n, p) for n, p in items(f, kind)]
        for p in plugin.get("also_scans", []) + plugin.get("warns", []):
            if os.path.exists(os.path.join(repo, p)) and p not in data["root_paths_in_use"]:
                print(f"{p} at the repo root: the {d['label']} plugin scans it by default; rename it or add it to root_paths_in_use in harness-paths.json")
        report(f"The {d['label']} plugin", loaded, d["shared_namespace"])
    loaded = []
    for kind_name, folders in d.get("workspace", {}).items():
        kind = {"layout": "folder"} if kind_name == "skill" else {"layout": "file", "ext": [".md"]}
        for f in folders:
            loaded += [(kind_name, n, p) for n, p in items(f, kind)]
    report(f"{d['label']}, with this repo open,", loaded, d["shared_namespace"])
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

versions=""
for f in plugin.json .antigravity-plugin/*.json .claude-plugin/*.json .codex-plugin/*.json .cursor-plugin/*.json .agents/plugins/*.json; do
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
$(grep -rnE "$OLD_PATH_PATTERN" README.md AGENTS.md CONTRIBUTING.md skills legacy scripts commands-source .claude .opencode .antigravity 2>/dev/null)
EOF

for f in * .[!.]*; do
  [ -e "$f" ] || [ -L "$f" ] || continue
  [ -d "$f" ] && [ ! -L "$f" ] && continue
  git check-ignore -q "$f" 2>/dev/null && continue
  case $TOP_FILES in *" $f "*) ;; *) fail "top-level file '$f' isn't in the allowed set (D18):$TOP_FILES" ;; esac
done

if [ $ERRORS -gt 0 ]; then
  printf '%d problem(s).\n' "$ERRORS" >&2
  exit 1
fi
printf 'ok: %d skills, phase commands (sources and wrappers in sync), wrappers, README, manifests, paths, top level\n' "$n_skills"
