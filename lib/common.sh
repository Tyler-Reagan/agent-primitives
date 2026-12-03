# Shared by install.sh and uninstall.sh. Kept to bash 3.2, which is what macOS ships as /bin/bash.

REPO_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
SRC_DIR="$REPO_DIR/commands"
SRC_DIR_REAL=$(cd "$SRC_DIR" 2>/dev/null && pwd -P)
DEST_DIR="${OPENCODE_COMMANDS_DIR:-${XDG_CONFIG_HOME:-$HOME/.config}/opencode/commands}"
# Cursor and cursor-agent (its CLI) both read user commands from here.
CURSOR_DIR="${CURSOR_COMMANDS_DIR:-$HOME/.cursor/commands}"

if [ -t 1 ]; then
  B=$'\033[1m' D=$'\033[2m' R=$'\033[31m' G=$'\033[32m' Y=$'\033[33m' N=$'\033[0m'
else
  B= D= R= G= Y= N=
fi

say()  { printf '%s\n' "$*"; }
warn() { printf '%s%s%s\n' "$Y" "$*" "$N" >&2; }
die()  { printf '%s%s%s\n' "$R" "$*" "$N" >&2; exit 1; }

# Accept a command as typed: /deslop, deslop.md and deslop are the same command.
normalize() { local n=${1#/}; printf '%s' "${n%.md}"; }

contains() {
  local needle=$1 x; shift
  for x in "$@"; do [ "$x" = "$needle" ] && return 0; done
  return 1
}

description_of() {
  awk 'NR==1 && $0!="---" {exit} NR>1 && $0=="---" {exit}
       /^description:/ {sub(/^description:[ \t]*/, ""); print; exit}' "$1" 2>/dev/null
}

# True if $1 is a symlink into this repo's commands/, even if its target has since been deleted.
is_ours() {
  [ -L "$1" ] || return 1
  local t d
  t=$(readlink "$1")
  case $t in /*) ;; *) t="$(dirname "$1")/$t" ;; esac
  d=$(cd "$(dirname "$t")" 2>/dev/null && pwd -P) || d=$(dirname "$t")
  [ "$d" = "$SRC_DIR_REAL" ]
}

# installed | missing | conflict (something else already sits at the destination)
status_of() {
  local dest="$DEST_DIR/$1.md"
  if is_ours "$dest"; then echo installed
  elif [ -e "$dest" ] || [ -L "$dest" ]; then echo conflict
  else echo missing
  fi
}

repo_commands() {
  CMD_NAMES=()
  local f
  for f in "$SRC_DIR"/*.md; do
    [ -f "$f" ] || continue
    f=${f##*/}; CMD_NAMES+=("${f%.md}")
  done
}

linked_commands() {
  LINK_NAMES=()
  local f
  for f in "$DEST_DIR"/*.md; do
    is_ours "$f" || continue
    f=${f##*/}; LINK_NAMES+=("${f%.md}")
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
