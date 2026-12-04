#!/usr/bin/env bash
# Remove links install.sh made. Paths this repo didn't link are never touched.

. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib/common.sh"

usage() {
  cat <<EOF
Usage: ./uninstall.sh [options] [name ...]

Removes links from the target folder that point into this repo. Anything else in that folder,
including paths install.sh backed up, is left alone.

With no arguments on a terminal, walks you through picking which items to remove.

  name ...      remove these (deslop, /deslop, deslop.md and pathfinder all work)
  -a, --all     remove every item this repo installed for the chosen target
  -l, --list    show the installed items, then exit
  --cursor      use Cursor's commands folder instead (shared by cursor-agent)
  --agy         use Antigravity's global skills folder instead (agy CLI and App)
  -h, --help    show this help

Folder: $DEST_DIR
(set OPENCODE_COMMANDS_DIR, CURSOR_COMMANDS_DIR with --cursor, or AGY_SKILLS_DIR with --agy)
EOF
}

ALL=0 LIST=0 WANT=()
while [ $# -gt 0 ]; do
  case $1 in
    -a|--all) ALL=1 ;;
    --cursor) use_target cursor ;;
    --agy) use_target agy ;;
    -l|--list) LIST=1 ;;
    -h|--help) usage; exit 0 ;;
    -*) die "Unknown option: $1 (see --help)" ;;
    *) WANT+=("$(normalize "$1")") ;;
  esac
  shift
done

linked_commands

# A link can outlive its source when the item is deleted from the repo.
note_of() {
  local dest desc_file
  dest=$(dest_path_of "$1")
  desc_file=$(desc_file_of "$DEST_DIR" "$1")
  if [ -f "$desc_file" ]; then description_of "$desc_file"
  elif [ -e "$dest" ]; then echo ""
  else echo "(no longer in the repo)"
  fi
}

if [ ${#LINK_NAMES[@]} = 0 ]; then
  [ ${#WANT[@]} -gt 0 ] && die "No ${ITEM_KIND}s from this repo are installed in $DEST_DIR"
  say "No ${ITEM_KIND}s from this repo are installed in $DEST_DIR."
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
    dest=$(dest_path_of "$name")
    if contains "$name" "${LINK_NAMES[@]}"; then
      SELECTED+=("$name")
    elif [ -e "$dest" ] || [ -L "$dest" ]; then
      die "/$name in $DEST_DIR wasn't installed from this repo; leaving it alone"
    else
      die "/$name isn't installed (see --list)"
    fi
  done
elif interactive; then
  say "${B}${TARGET_LABEL}: uninstall${N}"
  say "  from ${D}$DEST_DIR${N}"
  say "  ${D}only links into $SRC_DIR are listed${N}"
  say ""

  MENU_LABELS=() MENU_CHECKED=()
  for name in "${LINK_NAMES[@]}"; do
    MENU_LABELS+=("$(printf '%-16s %s' "/$name" "$(note_of "$name")")")
    MENU_CHECKED+=(0)
  done
  tui_select "Step 1 of 2 · Pick ${ITEM_KIND}s to remove" || { say "Cancelled, nothing changed."; exit 0; }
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
  die "Not a terminal: name the ${ITEM_KIND}s to remove, or pass --all (see --help)"
fi

removed=0 failed=0
for name in "${SELECTED[@]}"; do
  dest=$(dest_path_of "$name")
  if is_ours "$dest" && rm "$dest"; then
    say "  ${R}-${N} /$name"; removed=$((removed + 1))
    for b in "$dest".bak.*; do
      [ -e "$b" ] && say "    ${D}a path install.sh replaced is backed up at $b; mv it back to restore it${N}"
    done
  else
    warn "  ! /$name: couldn't remove $dest"; failed=$((failed + 1))
  fi
done

say ""
say "Removed $removed, failed $failed."
[ $failed = 0 ]
