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
TOP_FILES=" AGENTS.md CONTRIBUTING.md LICENSE README.md package.json .gitignore .gitattributes "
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
total_desc=0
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
    [ ${#desc} -le 220 ] || fail "$where: description is ${#desc} characters (max 220)"
    total_desc=$((total_desc + ${#desc}))
    case $desc in *"Use when"*) ;; *) fail "$where: description has no \"Use when\" trigger" ;; esac
  fi

  for key in $(printf '%s\n' "$fm" | awk -F'\t' '$1 != "meta" && $1 != "fm" { print $1 }'); do
    case $SPEC_KEYS in *" $key "*) ;; *) fail "$where: top-level key '$key' isn't allowed (spec keys plus disable-model-invocation; put the rest under metadata)" ;; esac
  done

  if [ -n "$has_dmi" ]; then
    [ "$dmi" = true ] || fail "$where: disable-model-invocation must be true when present (is '$dmi')"
    case $desc in *"Only when the user explicitly asks"*) ;; *) fail "$where: disable-model-invocation without \"Only when the user explicitly asks.\" in the description" ;; esac
  fi
done
[ $n_skills -gt 0 ] || fail "no skills found in $SKILLS_DIR"
[ $total_desc -le 6000 ] || fail "skill descriptions total $total_desc characters (max 6000)"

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

for d in "$SKILLS_DIR"/*/references/harness; do
  [ -d "$d" ] && fail "${d#"$SKILLS_DIR"/}: skills have no references/harness"
done
sync_refs_out=$(bash scripts/sync-references.sh --check 2>&1) || fail "shared references:"$'\n'"$sync_refs_out"

# Phase prompts, package.json, and agents.
while IFS= read -r msg; do
  [ -n "$msg" ] && fail "$msg"
done <<EOF
$("$PYTHON" - "$REPO_DIR" "$SKILLS_DIR" "$PHASE_COMMANDS" <<'PY'
import json, os, re, sys
repo, skills_dir, phases = sys.argv[1], sys.argv[2], sys.argv[3].split()

def front(text):
    m = re.match(r"---\n(.*?)\n---", text, re.S)
    return m.group(1) if m else None

for n in phases:
    rel = f"prompts/{n}.md"
    try:
        text = open(os.path.join(repo, rel), encoding="utf-8").read()
    except OSError:
        print(f"{rel}: missing (each phase command is a prompt file)")
        continue
    fm = front(text)
    if fm is None or not re.search(r"^description:\s*\S", fm, re.M):
        print(f"{rel}: missing front matter description")
    for s in sorted(set(re.findall(r"`([a-z0-9]+(?:-[a-z0-9]+)*)` skill", text))):
        if not os.path.isfile(os.path.join(skills_dir, s, "SKILL.md")):
            print(f"{rel}: names skill '{s}', which isn't in skills/")

pkg_path = os.path.join(repo, "package.json")
try:
    pkg = json.load(open(pkg_path, encoding="utf-8"))
except (OSError, json.JSONDecodeError):
    pkg = None
if not isinstance(pkg, dict):
    print("package.json: missing or not valid JSON")
elif not pkg.get("version"):
    print("package.json: no version field")

agents_dir = os.path.join(repo, "agents")
shipped = [os.path.join(repo, "prompts", f) for f in sorted(os.listdir(os.path.join(repo, "prompts")))] if os.path.isdir(os.path.join(repo, "prompts")) else []
if os.path.isdir(agents_dir):
    for fname in sorted(os.listdir(agents_dir)):
        fpath = os.path.join(agents_dir, fname)
        if not fname.endswith(".md") or not os.path.isfile(fpath):
            continue
        shipped.append(fpath)
        text = open(fpath, encoding="utf-8").read()
        fm = front(text)
        if fm is None:
            print(f"agents/{fname}: missing front matter (--- ... ---)")
        else:
            nm = re.search(r"^name:\s*(.+)$", fm, re.M)
            dm = re.search(r"^description:\s*(.+)$", fm, re.M)
            if not nm or nm.group(1).strip().strip('"').strip("'") != fname[:-3]:
                print(f"agents/{fname}: name must match filename '{fname[:-3]}'")
            if not dm or not dm.group(1).strip():
                print(f"agents/{fname}: missing description")
        matches = []
        for sname in sorted(os.listdir(skills_dir)):
            ref_path = os.path.join(skills_dir, sname, "references", fname)
            if os.path.isfile(ref_path):
                matches.append((sname, ref_path))
        if not matches:
            print(f"agents/{fname}: no fallback copy found under skills/*/references/{fname}")
        else:
            src_bytes = open(fpath, "rb").read()
            for sname, ref_path in matches:
                if open(ref_path, "rb").read() != src_bytes:
                    print(f"skills/{sname}/references/{fname} is out of date with agents/{fname}")

# No model or thinking default in anything that ships (comment-hater predates this and sets none).
for f in shipped:
    fm = front(open(f, encoding="utf-8").read())
    if fm and re.search(r"^(model|thinking):", fm, re.M):
        print(f"{os.path.relpath(f, repo)}: sets model or thinking; users override those")
PY
)
EOF

for dir in "$SKILLS_DIR"/*/; do
  [ -d "$dir" ] || continue
  n=${dir%/}; n=${n##*/}
  grep -qF "\`$n\`" README.md || fail "README.md doesn't list skill '$n' (as \`$n\`)"
done
for n in $PHASE_COMMANDS; do
  grep -qF "\`/$n" README.md || fail "README.md doesn't list phase command /$n (as \`/$n …\`)"
done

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
printf 'ok: %d skills, phase prompts, agents, shared references, README, package.json, top level\n' "$n_skills"
