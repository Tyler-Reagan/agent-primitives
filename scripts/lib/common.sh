# Shared by install.sh and uninstall.sh. Kept to bash 3.2, which is what macOS ships as /bin/bash.

REPO_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
OPENCODE_SRC_DIR="$REPO_DIR/commands"
OPENCODE_DIR="${OPENCODE_COMMANDS_DIR:-${XDG_CONFIG_HOME:-$HOME/.config}/opencode/commands}"
# Cursor and cursor-agent (its CLI) both read user commands from here.
CURSOR_DIR="${CURSOR_COMMANDS_DIR:-$HOME/.cursor/commands}"
# Both Antigravity CLI (agy) and Antigravity App read global skills from here.
AGY_SRC_DIR="$REPO_DIR/agy/skills"
AGY_DIR="${AGY_SKILLS_DIR:-$HOME/.gemini/config/skills}"

use_target() {
  TARGET=$1
  case $TARGET in
    opencode)
      ITEM_KIND=command
      TARGET_LABEL="OpenCode commands"
      SRC_DIR=$OPENCODE_SRC_DIR
      DEST_DIR=$OPENCODE_DIR
      ;;
    cursor)
      ITEM_KIND=command
      TARGET_LABEL="Cursor commands"
      SRC_DIR=$OPENCODE_SRC_DIR
      DEST_DIR=$CURSOR_DIR
      ;;
    agy)
      ITEM_KIND=skill
      TARGET_LABEL="Antigravity skills"
      SRC_DIR=$AGY_SRC_DIR
      DEST_DIR=$AGY_DIR
      ;;
  esac
  SRC_DIR_REAL=$(cd "$SRC_DIR" 2>/dev/null && pwd -P)
}

use_target opencode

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

src_path_of() {
  if [ "$ITEM_KIND" = skill ]; then printf '%s/%s' "$SRC_DIR" "$1"
  else printf '%s/%s.md' "$SRC_DIR" "$1"
  fi
}

dest_path_of() {
  if [ "$ITEM_KIND" = skill ]; then printf '%s/%s' "$DEST_DIR" "$1"
  else printf '%s/%s.md' "$DEST_DIR" "$1"
  fi
}

desc_file_of() {
  if [ "$ITEM_KIND" = skill ]; then printf '%s/%s/SKILL.md' "$1" "$2"
  else printf '%s/%s.md' "$1" "$2"
  fi
}

contains() {
  local needle=$1 x; shift
  for x in "$@"; do [ "$x" = "$needle" ] && return 0; done
  return 1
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

# True if $1 is a symlink into this repo's active source dir, even if its target has since been deleted.
is_ours() {
  [ -L "$1" ] || return 1
  local t d
  t=$(readlink "$1")
  t=${t%/}
  case $t in /*) ;; *) t="$(dirname "$1")/$t" ;; esac
  d=$(cd "$(dirname "$t")" 2>/dev/null && pwd -P) || d=$(dirname "$t")
  [ "$d" = "$SRC_DIR_REAL" ]
}

# installed | missing | conflict (something else already sits at the destination)
status_of() {
  local dest
  dest=$(dest_path_of "$1")
  if is_ours "$dest"; then echo installed
  elif [ -e "$dest" ] || [ -L "$dest" ]; then echo conflict
  else echo missing
  fi
}

repo_commands() {
  CMD_NAMES=()
  local f
  if [ "$ITEM_KIND" = skill ]; then
    for f in "$SRC_DIR"/*/SKILL.md; do
      [ -f "$f" ] || continue
      f=${f%/SKILL.md}; CMD_NAMES+=("${f##*/}")
    done
  else
    for f in "$SRC_DIR"/*.md; do
      [ -f "$f" ] || continue
      f=${f##*/}; CMD_NAMES+=("${f%.md}")
    done
  fi
}

linked_commands() {
  LINK_NAMES=()
  local f
  if [ "$ITEM_KIND" = skill ]; then
    for f in "$DEST_DIR"/*; do
      is_ours "$f" || continue
      LINK_NAMES+=("${f##*/}")
    done
  else
    for f in "$DEST_DIR"/*.md; do
      is_ours "$f" || continue
      f=${f##*/}; LINK_NAMES+=("${f%.md}")
    done
  fi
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
