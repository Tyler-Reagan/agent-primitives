#!/usr/bin/env bash
# Link this repo's OpenCode commands into OpenCode's commands folder.

. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib/common.sh"

usage() {
  cat <<EOF
Usage: ./install.sh [options] [command ...]

Links commands from commands/ into OpenCode's commands folder. The links point back at this
checkout, so a git pull updates every installed command.

With no arguments on a terminal, walks you through picking which commands to install.

  command ...   install these (deslop, /deslop and deslop.md all work)
  -a, --all     install every command in the repo
  -l, --list    show each command and whether it's installed, then exit
  -f, --force   if a different file already has a command's name, back it up and replace it
  --cursor      use Cursor's commands folder instead (shared by cursor-agent)
  -h, --help    show this help

Destination: $DEST_DIR
(set OPENCODE_COMMANDS_DIR, or CURSOR_COMMANDS_DIR with --cursor, to use another folder)
EOF
}

ALL=0 LIST=0 FORCE=0 WANT=()
while [ $# -gt 0 ]; do
  case $1 in
    -a|--all) ALL=1 ;;
    --cursor) DEST_DIR=$CURSOR_DIR ;;
    -l|--list) LIST=1 ;;
    -f|--force) FORCE=1 ;;
    -h|--help) usage; exit 0 ;;
    -*) die "Unknown option: $1 (see --help)" ;;
    *) WANT+=("$(normalize "$1")") ;;
  esac
  shift
done

repo_commands
[ ${#CMD_NAMES[@]} -gt 0 ] || die "No commands found in $SRC_DIR"

status_text() {
  case $1 in
    installed) echo "installed" ;;
    missing) echo "not installed" ;;
    conflict) echo "name taken" ;;
  esac
}

if [ $LIST = 1 ]; then
  say "Commands in $SRC_DIR -> $DEST_DIR"
  for name in "${CMD_NAMES[@]}"; do
    st=$(status_of "$name")
    case $st in installed) c=$G ;; conflict) c=$Y ;; *) c=$D ;; esac
    printf '  %-16s %s%-14s%s %s\n' "/$name" "$c" "$(status_text "$st")" "$N" "$(description_of "$SRC_DIR/$name.md")"
  done
  exit 0
fi

SELECTED=()
if [ $ALL = 1 ]; then
  SELECTED=("${CMD_NAMES[@]}")
elif [ ${#WANT[@]} -gt 0 ]; then
  for name in "${WANT[@]}"; do
    contains "$name" "${CMD_NAMES[@]}" || die "No command '$name' in $SRC_DIR (see --list)"
  done
  SELECTED=("${WANT[@]}")
elif interactive; then
  say "${B}OpenCode commands: install${N}"
  say "  from ${D}$SRC_DIR${N}"
  say "  into ${D}$DEST_DIR${N}"
  say ""

  MENU_LABELS=() MENU_CHECKED=()
  for name in "${CMD_NAMES[@]}"; do
    st=$(status_of "$name")
    MENU_LABELS+=("$(printf '%-16s %-15s %s' "/$name" "($(status_text "$st"))" "$(description_of "$SRC_DIR/$name.md")")")
    if [ "$st" = missing ]; then MENU_CHECKED+=(1); else MENU_CHECKED+=(0); fi
  done
  tui_select "Step 1 of 2 · Pick commands to install" || { say "Cancelled, nothing changed."; exit 0; }
  for ((i = 0; i < ${#CMD_NAMES[@]}; i++)); do
    [ "${MENU_CHECKED[$i]}" = 1 ] && SELECTED+=("${CMD_NAMES[$i]}")
  done
  [ ${#SELECTED[@]} -gt 0 ] || { say "Nothing selected, nothing changed."; exit 0; }

  say "${B}Step 2 of 2 · Review${N}"
  conflicts=0
  for name in "${SELECTED[@]}"; do
    case $(status_of "$name") in
      missing)   say "  ${G}link${N}     /$name" ;;
      installed) say "  ${D}keep${N}     /$name ${D}(already linked)${N}" ;;
      conflict)  say "  ${Y}replace${N}  /$name ${D}($DEST_DIR/$name.md is another file)${N}"; conflicts=$((conflicts + 1)) ;;
    esac
  done
  say ""
  if [ $conflicts -gt 0 ] && [ $FORCE = 0 ]; then
    if ask "Back up and replace the $conflicts file(s) marked replace? [y/N]" n; then
      FORCE=1
    else
      say "Those will be skipped."
    fi
  fi
  ask "Proceed? [Y/n]" y || { say "Cancelled, nothing changed."; exit 0; }
  say ""
else
  die "Not a terminal: name the commands to install, or pass --all (see --help)"
fi

mkdir -p "$DEST_DIR" || die "Couldn't create $DEST_DIR"

linked=0 skipped=0 failed=0
for name in "${SELECTED[@]}"; do
  src="$SRC_DIR/$name.md" dest="$DEST_DIR/$name.md"
  case $(status_of "$name") in
    installed)
      say "  = /$name already linked" ;;
    missing)
      if ln -s "$src" "$dest"; then say "  ${G}+${N} /$name"; linked=$((linked + 1))
      else warn "  ! /$name: couldn't link"; failed=$((failed + 1)); fi ;;
    conflict)
      if [ $FORCE = 1 ]; then
        backup="$dest.bak.$(date +%Y%m%d%H%M%S)"
        if mv "$dest" "$backup" && ln -s "$src" "$dest"; then
          say "  ${G}+${N} /$name ${D}(replaced; the old file is at $backup)${N}"; linked=$((linked + 1))
        else
          warn "  ! /$name: couldn't replace $dest"; failed=$((failed + 1))
        fi
      else
        warn "  ! /$name skipped: $dest is another file (--force backs it up and replaces it)"
        skipped=$((skipped + 1))
      fi ;;
  esac
done

say ""
say "Linked $linked, skipped $skipped, failed $failed."
if [ $linked -gt 0 ]; then
  say "Type the command in a new OpenCode session. To check it registered:"
  say "  ${D}opencode api GET /api/command${N}"
fi
[ $((skipped + failed)) = 0 ]
