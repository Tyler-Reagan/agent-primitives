# Shared by link.sh and unlink.sh. Kept to bash 3.2, which is what macOS ships as /bin/bash.

REPO_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
CONFIG_HOME=${XDG_CONFIG_HOME:-$HOME/.config}

AGENTS_DIR=${AGENTS_SKILLS_DIR:-$HOME/.agents/skills}
CLAUDE_SKILLS=${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}
CLAUDE_COMMANDS=${CLAUDE_COMMANDS_DIR:-$HOME/.claude/commands}
OPENCODE_COMMANDS=${OPENCODE_COMMANDS_DIR:-$CONFIG_HOME/opencode/commands}
OPENCODE_SKILLS=${OPENCODE_SKILLS_DIR:-$CONFIG_HOME/opencode/skills}
# Both Antigravity CLI (agy) and Antigravity App read global skills from here.
AGY_DIR=${AGY_SKILLS_DIR:-$HOME/.gemini/config/skills}

ALL_TARGETS="agents claude opencode agy cursor"

target_label() {
  case $1 in
    agents) echo "Agent Skills folder (Codex, Cursor, OpenCode)" ;;
    claude) echo "Claude Code" ;;
    opencode) echo "OpenCode (commands, legacy skills)" ;;
    agy) echo "Antigravity (agy CLI and App)" ;;
    cursor) echo "Cursor" ;;
  esac
}

# A target with nothing to link says why.
target_note() {
  case $1 in
    cursor) echo "nothing to link: Cursor reads skills from ~/.agents/skills (use --agents), and whether ~/.cursor/commands takes the .claude/commands format is unverified" ;;
  esac
}

# Sets G_KIND, G_SRC, G_DEST: the (kind, source folder, destination folder) groups of target $1.
target_groups() {
  G_KIND=() G_SRC=() G_DEST=()
  case $1 in
    agents)   _group skill "$REPO_DIR/skills" "$AGENTS_DIR" ;;
    claude)   _group skill "$REPO_DIR/skills" "$CLAUDE_SKILLS"
              _group command "$REPO_DIR/.claude/commands" "$CLAUDE_COMMANDS" ;;
    opencode) _group command "$REPO_DIR/.opencode/commands" "$OPENCODE_COMMANDS"
              _group skill "$REPO_DIR/legacy/opencode" "$OPENCODE_SKILLS" ;;
    agy)      _group skill "$REPO_DIR/skills" "$AGY_DIR"
              _group skill "$REPO_DIR/legacy/antigravity" "$AGY_DIR" ;;
    cursor)   ;;
  esac
}
_group() { G_KIND+=("$1"); G_SRC+=("$2"); G_DEST+=("$3"); }

if [ -t 1 ]; then
  B=$'\033[1m' D=$'\033[2m' R=$'\033[31m' G=$'\033[32m' Y=$'\033[33m' N=$'\033[0m'
else
  B= D= R= G= Y= N=
fi

say()  { printf '%s\n' "$*"; }
warn() { printf '%s%s%s\n' "$Y" "$*" "$N" >&2; }
die()  { printf '%s%s%s\n' "$R" "$*" "$N" >&2; exit 1; }

# Accept a name as typed: /deslop, deslop.md, deslop/ and deslop are the same item.
normalize() { local n=${1#/}; n=${n%/}; printf '%s' "${n%.md}"; }

contains() {
  local needle=$1 x; shift
  for x in "$@"; do [ "$x" = "$needle" ] && return 0; done
  return 1
}

# item_path kind dir name: where an item lives inside dir.
item_path() {
  if [ "$1" = skill ]; then printf '%s/%s' "$2" "$3"; else printf '%s/%s.md' "$2" "$3"; fi
}

desc_file() {
  if [ "$1" = skill ]; then printf '%s/SKILL.md' "$2"; else printf '%s' "$2"; fi
}

description_of() {
  awk '
    NR==1 && $0!="---" { exit }
    NR>1 && $0=="---" { if (in_desc) print out; exit }
    in_desc {
      if ($0 ~ /^[ \t]+/) {
        sub(/^[ \t]+/, "")
        out = (out == "" ? $0 : out " " $0)
        next
      } else {
        print out
        exit
      }
    }
    /^description:[ \t]*/ {
      val = $0
      sub(/^description:[ \t]*/, "", val)
      if (val == "" || val ~ /^[>|][+-]?$/) {
        in_desc = 1
        out = ""
        next
      }
      print val
      exit
    }
  ' "$1" 2>/dev/null
}

real_dir() { (cd "$1" 2>/dev/null && pwd -P); }

# True if $1 is a symlink into the real folder $2, even if its target has since been deleted.
is_ours() {
  [ -L "$1" ] || return 1
  local t d
  t=$(readlink "$1")
  t=${t%/}
  case $t in /*) ;; *) t="$(dirname "$1")/$t" ;; esac
  d=$(cd "$(dirname "$t")" 2>/dev/null && pwd -P) || d=$(dirname "$t")
  [ "$d" = "$2" ]
}

# installed | missing | conflict (something else already sits at the destination)
status_of() { # dest src_real
  if is_ours "$1" "$2"; then echo installed
  elif [ -e "$1" ] || [ -L "$1" ]; then echo conflict
  else echo missing
  fi
}

status_text() {
  case $1 in
    installed) echo "linked" ;;
    missing) echo "not linked" ;;
    conflict) echo "name taken" ;;
  esac
}

# Entries: one per (target, item). E_TARGET E_KIND E_NAME E_SRC E_DEST E_SRCREAL.
reset_entries() { E_TARGET=() E_KIND=() E_NAME=() E_SRC=() E_DEST=() E_SRCREAL=(); }
add_entry() { E_TARGET+=("$1"); E_KIND+=("$2"); E_NAME+=("$3"); E_SRC+=("$4"); E_DEST+=("$5"); E_SRCREAL+=("$6"); }

# Every item the repo offers for the chosen targets.
repo_entries() {
  reset_entries
  local t g f name real
  for t in "${TARGETS[@]}"; do
    target_groups "$t"
    for ((g = 0; g < ${#G_KIND[@]}; g++)); do
      real=$(real_dir "${G_SRC[$g]}") || continue
      if [ "${G_KIND[$g]}" = skill ]; then
        for f in "${G_SRC[$g]}"/*/SKILL.md; do
          [ -f "$f" ] || continue
          f=${f%/SKILL.md}; name=${f##*/}
          add_entry "$t" skill "$name" "$f" "$(item_path skill "${G_DEST[$g]}" "$name")" "$real"
        done
      else
        for f in "${G_SRC[$g]}"/*.md; do
          [ -f "$f" ] || continue
          name=${f##*/}; name=${name%.md}
          add_entry "$t" command "$name" "$f" "$(item_path command "${G_DEST[$g]}" "$name")" "$real"
        done
      fi
    done
  done
}

# Every link in the chosen targets' folders that points into this repo.
linked_entries() {
  reset_entries
  local t g f name real
  for t in "${TARGETS[@]}"; do
    target_groups "$t"
    for ((g = 0; g < ${#G_KIND[@]}; g++)); do
      real=$(real_dir "${G_SRC[$g]}") || continue
      for f in "${G_DEST[$g]}"/*; do
        is_ours "$f" "$real" || continue
        name=${f##*/}
        [ "${G_KIND[$g]}" = command ] && name=${name%.md}
        add_entry "$t" "${G_KIND[$g]}" "$name" "$(readlink "$f")" "$f" "$real"
      done
    done
  done
}

# Parses the options both scripts share; the rest go to WANT. Sets TARGETS, ALL, LIST, FORCE, DRY_RUN.
parse_args() {
  TARGETS=() WANT=() ALL=0 LIST=0 FORCE=0 DRY_RUN=0
  while [ $# -gt 0 ]; do
    case $1 in
      --agents|--claude|--opencode|--agy|--cursor)
        contains "${1#--}" ${TARGETS[@]+"${TARGETS[@]}"} || TARGETS+=("${1#--}") ;;
      -a|--all) ALL=1 ;;
      -l|--list) LIST=1 ;;
      -f|--force) FORCE=1 ;;
      -n|--dry-run) DRY_RUN=1 ;;
      -h|--help) usage; exit 0 ;;
      -*) die "Unknown option: $1 (see --help)" ;;
      *) WANT+=("$(normalize "$1")") ;;
    esac
    shift
  done
  [ ${#TARGETS[@]} -gt 0 ] || TARGETS=(agents)
}

print_target_notes() {
  local t note
  for t in "${TARGETS[@]}"; do
    note=$(target_note "$t")
    [ -n "$note" ] && say "${D}$(target_label "$t"): $note${N}"
  done
  return 0
}

# Keeps only the entries named in WANT. Fails on a name no chosen target has.
select_wanted() {
  local i w found
  SELECTED=()
  for w in "${WANT[@]}"; do
    found=0
    for ((i = 0; i < ${#E_NAME[@]}; i++)); do
      if [ "${E_NAME[$i]}" = "$w" ]; then SELECTED+=("$i"); found=1; fi
    done
    [ $found = 1 ] || die "No item '$w' for ${TARGETS[*]} (see --list)"
  done
}

interactive() { [ -t 0 ] && [ -t 1 ]; }

ask() { # ask "prompt" y|n  (the default when Enter is pressed)
  local a
  printf '%s ' "$1" >/dev/tty
  IFS= read -r a </dev/tty || a=
  case ${a:-$2} in y|Y|yes|Yes|YES) return 0 ;; *) return 1 ;; esac
}

_TUI_ACTIVE=
_tui_cleanup() { [ -n "$_TUI_ACTIVE" ] && printf '\033[?25h' >/dev/tty; }
trap _tui_cleanup EXIT
trap 'exit 130' INT TERM

# Checkbox menu over MENU_LABELS, with MENU_CHECKED (0/1 per item) as the starting state and the
# result. Returns 1 if the user quits.
tui_select() {
  local title=$1 n=${#MENU_LABELS[@]} cur=0 drawn=0 key rest i mark label
  local cols; cols=$(tput cols 2>/dev/null || echo 80)
  _TUI_ACTIVE=1
  printf '\033[?25l' >/dev/tty
  while :; do
    [ $drawn = 1 ] && printf '\033[%dA' $((n + 2)) >/dev/tty
    printf '\033[2K%s%s%s\n' "$B" "$title" "$N" >/dev/tty
    for ((i = 0; i < n; i++)); do
      mark='[ ]'; [ "${MENU_CHECKED[$i]}" = 1 ] && mark='[x]'
      label="${mark} ${MENU_LABELS[$i]}"
      label=${label:0:$((cols - 4))}
      if [ $i = $cur ]; then
        printf '\033[2K\033[7m> %s\033[0m\n' "$label" >/dev/tty
      else
        printf '\033[2K  %s\n' "$label" >/dev/tty
      fi
    done
    printf '\033[2K%s↑/↓ move · space toggle · a all · n none · enter confirm · q quit%s\n' "$D" "$N" >/dev/tty
    drawn=1

    IFS= read -rsn1 key </dev/tty
    case $key in
      $'\033')
        rest=
        read -rsn2 -t 1 rest </dev/tty
        case $rest in
          '[A') cur=$(( (cur - 1 + n) % n )) ;;
          '[B') cur=$(( (cur + 1) % n )) ;;
        esac ;;
      k) cur=$(( (cur - 1 + n) % n )) ;;
      j) cur=$(( (cur + 1) % n )) ;;
      ' ') if [ "${MENU_CHECKED[$cur]}" = 1 ]; then MENU_CHECKED[$cur]=0; else MENU_CHECKED[$cur]=1; fi ;;
      a) for ((i = 0; i < n; i++)); do MENU_CHECKED[$i]=1; done ;;
      n) for ((i = 0; i < n; i++)); do MENU_CHECKED[$i]=0; done ;;
      '') break ;;
      q|Q) printf '\033[?25h' >/dev/tty; _TUI_ACTIVE=; return 1 ;;
    esac
  done
  printf '\033[?25h' >/dev/tty
  _TUI_ACTIVE=
  say ""
}
