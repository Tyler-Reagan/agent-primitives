#!/usr/bin/env bash
# Link this repo's commands (OpenCode / Cursor) or skills (Antigravity) into the target folder.

. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib/common.sh"

usage() {
  cat <<EOF
Usage: ./install.sh [options] [name ...]

Links commands from commands/ into OpenCode's (or Cursor's) commands folder, or skills from
agy/skills/ into Antigravity's skills folder with --agy. The links point back at this checkout,
so a git pull updates every installed item.

With no arguments on a terminal, walks you through picking which items to install.

  name ...      install these (deslop, /deslop, deslop.md and pathfinder all work)
  -a, --all     install every item for the chosen target
  -l, --list    show each item and whether it's installed, then exit
  -f, --force   if something else already has an item's name, back it up and replace it
  --cursor      use Cursor's commands folder instead (shared by cursor-agent)
  --agy         link agy/skills/ into Antigravity's global skills folder (agy CLI and App)
  -h, --help    show this help

Source:      $SRC_DIR
Destination: $DEST_DIR
(set OPENCODE_COMMANDS_DIR, CURSOR_COMMANDS_DIR with --cursor, or AGY_SKILLS_DIR with --agy)
EOF
}

ALL=0 LIST=0 FORCE=0 WANT=()
while [ $# -gt 0 ]; do
  case $1 in
    -a|--all) ALL=1 ;;
    --cursor) use_target cursor ;;
    --agy) use_target agy ;;
    -l|--list) LIST=1 ;;
    -f|--force) FORCE=1 ;;
    -h|--help) usage; exit 0 ;;
    -*) die "Unknown option: $1 (see --help)" ;;
    *) WANT+=("$(normalize "$1")") ;;
  esac
  shift
done

repo_commands
[ ${#CMD_NAMES[@]} -gt 0 ] || die "No ${ITEM_KIND}s found in $SRC_DIR"

status_text() {
  case $1 in
    installed) echo "installed" ;;
    missing) echo "not installed" ;;
    conflict) echo "name taken" ;;
  esac
}

if [ $LIST = 1 ]; then
  say "${TARGET_LABEL} in $SRC_DIR -> $DEST_DIR"
  for name in "${CMD_NAMES[@]}"; do
    st=$(status_of "$name")
    case $st in installed) c=$G ;; conflict) c=$Y ;; *) c=$D ;; esac
    printf '  %-16s %s%-14s%s %s\n' "/$name" "$c" "$(status_text "$st")" "$N" "$(description_of "$(desc_file_of "$SRC_DIR" "$name")")"
  done
  exit 0
fi

SELECTED=()
if [ $ALL = 1 ]; then
  SELECTED=("${CMD_NAMES[@]}")
elif [ ${#WANT[@]} -gt 0 ]; then
  for name in "${WANT[@]}"; do
    contains "$name" "${CMD_NAMES[@]}" || die "No $ITEM_KIND '$name' in $SRC_DIR (see --list)"
  done
  SELECTED=("${WANT[@]}")
elif interactive; then
  say "${B}${TARGET_LABEL}: install${N}"
  say "  from ${D}$SRC_DIR${N}"
  say "  into ${D}$DEST_DIR${N}"
  say ""

  MENU_LABELS=() MENU_CHECKED=()
  for name in "${CMD_NAMES[@]}"; do
    st=$(status_of "$name")
    MENU_LABELS+=("$(printf '%-16s %-15s %s' "/$name" "($(status_text "$st"))" "$(description_of "$(desc_file_of "$SRC_DIR" "$name")")")")
    if [ "$st" = missing ]; then MENU_CHECKED+=(1); else MENU_CHECKED+=(0); fi
  done
  tui_select "Step 1 of 2 · Pick ${ITEM_KIND}s to install" || { say "Cancelled, nothing changed."; exit 0; }
  for ((i = 0; i < ${#CMD_NAMES[@]}; i++)); do
    [ "${MENU_CHECKED[$i]}" = 1 ] && SELECTED+=("${CMD_NAMES[$i]}")
  done
  [ ${#SELECTED[@]} -gt 0 ] || { say "Nothing selected, nothing changed."; exit 0; }

  say "${B}Step 2 of 2 · Review${N}"
  conflicts=0
  for name in "${SELECTED[@]}"; do
    dest=$(dest_path_of "$name")
    case $(status_of "$name") in
      missing)   say "  ${G}link${N}     /$name" ;;
      installed) say "  ${D}keep${N}     /$name ${D}(already linked)${N}" ;;
      conflict)  say "  ${Y}replace${N}  /$name ${D}($dest already exists)${N}"; conflicts=$((conflicts + 1)) ;;
    esac
  done
  say ""
  if [ $conflicts -gt 0 ] && [ $FORCE = 0 ]; then
    if ask "Back up and replace the $conflicts existing path(s) marked replace? [y/N]" n; then
      FORCE=1
    else
      say "Those will be skipped."
    fi
  fi
  ask "Proceed? [Y/n]" y || { say "Cancelled, nothing changed."; exit 0; }
  say ""
else
  die "Not a terminal: name the ${ITEM_KIND}s to install, or pass --all (see --help)"
fi

mkdir -p "$DEST_DIR" || die "Couldn't create $DEST_DIR"

linked=0 skipped=0 failed=0
for name in "${SELECTED[@]}"; do
  src=$(src_path_of "$name") dest=$(dest_path_of "$name")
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
          say "  ${G}+${N} /$name ${D}(replaced; the old path is at $backup)${N}"; linked=$((linked + 1))
        else
          warn "  ! /$name: couldn't replace $dest"; failed=$((failed + 1))
        fi
      else
        warn "  ! /$name skipped: $dest already exists (--force backs it up and replaces it)"
        skipped=$((skipped + 1))
      fi ;;
  esac
done

say ""
say "Linked $linked, skipped $skipped, failed $failed."
if [ $linked -gt 0 ]; then
  case $TARGET in
    opencode)
      say "Type the command in a new OpenCode session. To check it registered:"
      say "  ${D}opencode api GET /api/command${N}"
      ;;
    cursor)
      say "Type the command in Cursor or cursor-agent."
      ;;
    agy)
      say "Run /skills reload in agy, or start a new session. Both agy CLI and Antigravity App read $DEST_DIR."
      ;;
  esac
fi
[ $((skipped + failed)) = 0 ]
