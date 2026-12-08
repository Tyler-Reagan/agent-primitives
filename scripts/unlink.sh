#!/usr/bin/env bash
# Remove links link.sh made. Paths this repo didn't link are never touched.

. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib/common.sh"

usage() {
  cat <<EOF
Usage: scripts/unlink.sh [targets] [options] [name ...]

Removes links in a harness's folders that point into this checkout. Anything else there,
including paths link.sh backed up, is left alone. Targets are the same as link.sh's (--agents,
--claude, --opencode, --agy, --cursor) and combine; the default is --agents.

With no names on a terminal, walks you through picking items.

  name ...      remove these (deslop, /deslop, deslop.md all work)
  -a, --all     remove every link this repo made for the chosen targets
  -l, --list    show the links, per target, then exit
  -n, --dry-run print each link it would remove, and change nothing
  -h, --help    show this help

Folders can be overridden with the same variables as link.sh (see link.sh --help).
EOF
}

parse_args "$@"
linked_entries

# A link can outlive its source when the item is deleted from the repo.
note_of() {
  if [ -e "${E_DEST[$1]}" ]; then description_of "$(desc_file "${E_KIND[$1]}" "${E_DEST[$1]}")"
  else echo "(no longer in the repo)"
  fi
}

if [ $LIST = 1 ]; then
  for t in "${TARGETS[@]}"; do
    say "${B}$(target_label "$t")${N} ${D}(--$t)${N}"
    n=0
    for ((i = 0; i < ${#E_NAME[@]}; i++)); do
      [ "${E_TARGET[$i]}" = "$t" ] || continue
      printf '  %-24s %-8s %s\n' "${E_NAME[$i]}" "${E_KIND[$i]}" "${E_DEST[$i]}"
      n=$((n + 1))
    done
    [ $n = 0 ] && say "  ${D}no links from this repo${N}"
  done
  exit 0
fi

if [ ${#E_NAME[@]} = 0 ]; then
  [ ${#WANT[@]} -gt 0 ] && die "No links from this repo for ${TARGETS[*]}"
  say "No links from this repo for ${TARGETS[*]}."
  exit 0
fi

SELECTED=()
if [ $ALL = 1 ]; then
  for ((i = 0; i < ${#E_NAME[@]}; i++)); do SELECTED+=("$i"); done
elif [ ${#WANT[@]} -gt 0 ]; then
  select_wanted
elif interactive; then
  say "${B}Unlink: only links into ${D}$REPO_DIR${N}${B} are listed${N}"
  say ""
  MENU_LABELS=() MENU_CHECKED=()
  for ((i = 0; i < ${#E_NAME[@]}; i++)); do
    MENU_LABELS+=("$(printf '%-9s %-8s %-24s %s' "${E_TARGET[$i]}" "${E_KIND[$i]}" "${E_NAME[$i]}" "$(note_of "$i")")")
    MENU_CHECKED+=(0)
  done
  tui_select "Step 1 of 2 · Pick links to remove" || { say "Cancelled, nothing changed."; exit 0; }
  for ((i = 0; i < ${#E_NAME[@]}; i++)); do
    [ "${MENU_CHECKED[$i]}" = 1 ] && SELECTED+=("$i")
  done
  [ ${#SELECTED[@]} -gt 0 ] || { say "Nothing selected, nothing changed."; exit 0; }

  if [ $DRY_RUN = 0 ]; then
    say "${B}Step 2 of 2 · Review${N}"
    for i in "${SELECTED[@]}"; do say "  ${R}remove${N}  ${E_DEST[$i]}"; done
    say ""
    ask "Proceed? [y/N]" n || { say "Cancelled, nothing changed."; exit 0; }
    say ""
  fi
else
  die "Not a terminal: name the items to remove, or pass --all (see --help)"
fi

if [ $DRY_RUN = 1 ]; then
  say "Dry run: nothing is changed."
  for i in "${SELECTED[@]}"; do say "  remove   ${E_DEST[$i]} -> ${E_SRC[$i]}"; done
  exit 0
fi

removed=0 failed=0
for i in "${SELECTED[@]}"; do
  dest=${E_DEST[$i]} label="${E_TARGET[$i]}/${E_NAME[$i]}"
  if is_ours "$dest" "${E_SRCREAL[$i]}" && rm "$dest"; then
    say "  ${R}-${N} $label ${D}($dest)${N}"; removed=$((removed + 1))
    for b in "$dest".bak.*; do
      [ -e "$b" ] && say "    ${D}a path link.sh replaced is backed up at $b; mv it back to restore it${N}"
    done
  else
    warn "  ! $label: couldn't remove $dest"; failed=$((failed + 1))
  fi
done

say ""
say "Removed $removed, failed $failed."
[ $failed = 0 ]
