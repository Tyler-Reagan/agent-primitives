#!/usr/bin/env bash
# Remove the command links install.sh made. Files this repo didn't link are never touched.

. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib/common.sh"

usage() {
  cat <<EOF
Usage: ./uninstall.sh [options] [command ...]

Removes links from OpenCode's commands folder that point into this repo. Anything else in that
folder, including files install.sh backed up, is left alone.

With no arguments on a terminal, walks you through picking which commands to remove.

  command ...   remove these (deslop, /deslop and deslop.md all work)
  -a, --all     remove every command this repo installed
  -l, --list    show the installed commands, then exit
  --cursor      use Cursor's commands folder instead (shared by cursor-agent)
  -h, --help    show this help

Folder: $DEST_DIR
(set OPENCODE_COMMANDS_DIR, or CURSOR_COMMANDS_DIR with --cursor, to use another folder)
EOF
}

ALL=0 LIST=0 WANT=()
while [ $# -gt 0 ]; do
  case $1 in
    -a|--all) ALL=1 ;;
    --cursor) DEST_DIR=$CURSOR_DIR ;;
    -l|--list) LIST=1 ;;
    -h|--help) usage; exit 0 ;;
    -*) die "Unknown option: $1 (see --help)" ;;
    *) WANT+=("$(normalize "$1")") ;;
  esac
  shift
done

linked_commands

# A link can outlive its command when the command is deleted from the repo.
note_of() {
  local dest="$DEST_DIR/$1.md"
  if [ -e "$dest" ]; then description_of "$dest"; else echo "(no longer in the repo)"; fi
}

if [ ${#LINK_NAMES[@]} = 0 ]; then
  [ ${#WANT[@]} -gt 0 ] && die "No commands from this repo are installed in $DEST_DIR"
  say "No commands from this repo are installed in $DEST_DIR."
  exit 0
fi

if [ $LIST = 1 ]; then
  say "Installed from $SRC_DIR into $DEST_DIR"
  for name in "${LINK_NAMES[@]}"; do
    printf '  %-16s %s\n' "/$name" "$(note_of "$name")"
  done
  exit 0
fi

SELECTED=()
if [ $ALL = 1 ]; then
  SELECTED=("${LINK_NAMES[@]}")
elif [ ${#WANT[@]} -gt 0 ]; then
  for name in "${WANT[@]}"; do
    if contains "$name" "${LINK_NAMES[@]}"; then
      SELECTED+=("$name")
    elif [ -e "$DEST_DIR/$name.md" ] || [ -L "$DEST_DIR/$name.md" ]; then
      die "/$name in $DEST_DIR wasn't installed from this repo; leaving it alone"
    else
      die "/$name isn't installed (see --list)"
    fi
  done
elif interactive; then
  say "${B}OpenCode commands: uninstall${N}"
  say "  from ${D}$DEST_DIR${N}"
  say "  ${D}only links into $SRC_DIR are listed${N}"
  say ""

  MENU_LABELS=() MENU_CHECKED=()
  for name in "${LINK_NAMES[@]}"; do
    MENU_LABELS+=("$(printf '%-16s %s' "/$name" "$(note_of "$name")")")
    MENU_CHECKED+=(0)
  done
  tui_select "Step 1 of 2 · Pick commands to remove" || { say "Cancelled, nothing changed."; exit 0; }
  for ((i = 0; i < ${#LINK_NAMES[@]}; i++)); do
    [ "${MENU_CHECKED[$i]}" = 1 ] && SELECTED+=("${LINK_NAMES[$i]}")
  done
  [ ${#SELECTED[@]} -gt 0 ] || { say "Nothing selected, nothing changed."; exit 0; }

  say "${B}Step 2 of 2 · Review${N}"
  for name in "${SELECTED[@]}"; do say "  ${R}remove${N}  /$name"; done
  say ""
  ask "Proceed? [y/N]" n || { say "Cancelled, nothing changed."; exit 0; }
  say ""
else
  die "Not a terminal: name the commands to remove, or pass --all (see --help)"
fi

removed=0 failed=0
for name in "${SELECTED[@]}"; do
  dest="$DEST_DIR/$name.md"
  if is_ours "$dest" && rm "$dest"; then
    say "  ${R}-${N} /$name"; removed=$((removed + 1))
    for b in "$dest".bak.*; do
      [ -e "$b" ] && say "    ${D}a file install.sh replaced is backed up at $b; mv it back to restore it${N}"
    done
  else
    warn "  ! /$name: couldn't remove $dest"; failed=$((failed + 1))
  fi
done

say ""
say "Removed $removed, failed $failed."
[ $failed = 0 ]
