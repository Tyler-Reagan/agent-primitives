#!/bin/bash
# Checks the repo's conventions (CONTRIBUTING.md). bash 3.2, no dependencies beyond macOS's python3.
# SKILLS_DIR overrides the folder whose skills are checked (for testing the checks themselves).

REPO_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
SKILLS_DIR=${SKILLS_DIR:-$REPO_DIR/skills}
cd "$REPO_DIR" || exit 2

ERRORS=0
fail() { printf 'FAIL %s\n' "$*" >&2; ERRORS=$((ERRORS + 1)); }

SPEC_KEYS=" name description license compatibility metadata allowed-tools disable-model-invocation "
PHASE_COMMANDS="spec plan build test review ship"
# Backticked names in a command that are capabilities, not skills.
CAPABILITIES=" ask-user explore-readonly fresh-builder plan-mode plan-dir pages-dir show-page review goal-loop session-title "
TOP_FILES=" AGENTS.md CLAUDE.md CONTRIBUTING.md LICENSE README.md plugin.json .gitignore .gitattributes "
ADAPTERS=".opencode/commands:md .gemini/commands:toml"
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
    */setup-agent-primitives/references/*|*/references/harness/*) continue ;;
  esac
  fail "harness tool name in skill text: ${hit#"$SKILLS_DIR"/}"
done <<EOF
$(grep -rnE "$TOOL_PATTERN" "$SKILLS_DIR" 2>/dev/null)
EOF

wrapped=""
for a in $ADAPTERS; do
  d=${a%%:*} ext=${a##*:}
  for f in "$d"/*."$ext"; do
    [ -f "$f" ] || continue
    n=${f##*/}; n=${n%.$ext}
    case " $wrapped " in *" $n "*) ;; *) wrapped="$wrapped $n" ;; esac
  done
done
for n in $wrapped; do
  for a in $ADAPTERS; do
    d=${a%%:*} ext=${a##*:}
    [ -f "$d/$n.$ext" ] || fail "wrapper $d/$n.$ext is missing (every wrapped skill needs both)"
  done
done
for a in $ADAPTERS; do
  d=${a%%:*} ext=${a##*:}
  for f in "$d"/*."$ext"; do
    [ -f "$f" ] || continue
    n=${f##*/}; n=${n%.$ext}
    if [ "$ext" = md ]; then
      front_matter "$f" | grep -q $'^description\t.' || fail "$f: missing description"
    else
      grep -q '^description = "' "$f" || fail "$f: missing description"
    fi
    case " $PHASE_COMMANDS " in *" $n "*) continue ;; esac
    [ -f "$REPO_DIR/skills/$n/SKILL.md" ] || fail "$f: neither a phase command ($PHASE_COMMANDS) nor a wrapper of a skill in skills/"
  done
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

# Phase commands: in all three adapters, composing skills that exist and that the model can load.
for n in $PHASE_COMMANDS; do
  for f in .claude/commands/$n.md .opencode/commands/$n.md .gemini/commands/$n.toml; do
    [ -f "$f" ] || { fail "phase command $f is missing (each phase command needs .claude, .opencode and .gemini)"; continue; }
    n_named=0
    for s in $(grep -oE '`[a-z0-9]+(-[a-z0-9]+)*`' "$f" | tr -d '`' | sort -u); do
      case $CAPABILITIES in *" $s "*) continue ;; esac
      n_named=$((n_named + 1))
      if [ ! -f "$REPO_DIR/skills/$s/SKILL.md" ]; then
        fail "$f: invokes skill '$s', which isn't in skills/"
      elif front_matter "$REPO_DIR/skills/$s/SKILL.md" | grep -q $'^disable-model-invocation\t'; then
        fail "$f: invokes skill '$s', which has disable-model-invocation (Claude Code can't load it from a command)"
      fi
    done
    [ $n_named -gt 0 ] || fail "$f: invokes no skill"
  done
done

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
for f in plugin.json .claude-plugin/*.json .codex-plugin/*.json .cursor-plugin/*.json .agents/plugins/*.json; do
  [ -f "$f" ] || { fail "manifest $f is missing"; continue; }
  if ! python3 -m json.tool "$f" >/dev/null 2>&1; then
    fail "$f isn't valid JSON"
    continue
  fi
  for v in $(python3 -c '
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
$(grep -rnE "$OLD_PATH_PATTERN" README.md AGENTS.md CONTRIBUTING.md skills legacy scripts .claude .gemini .opencode 2>/dev/null)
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
printf 'ok: %d skills, phase commands, wrappers, README, manifests, paths, top level\n' "$n_skills"
