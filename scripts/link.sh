#!/usr/bin/env bash
# Link this repo's skills and command wrappers into each harness's folders.

. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib/common.sh"

usage() {
  cat <<EOF
Usage: scripts/link.sh [targets] [options] [name ...]

Symlinks skills and command wrappers from this checkout into a harness's folders, so edits and
git pulls are live. Targets combine; the default is --agents.

  --agents      skills/*                -> $AGENTS_DIR
  --claude      skills/*                -> $CLAUDE_SKILLS
                .claude/commands/*      -> $CLAUDE_COMMANDS
  --opencode    .opencode/commands/*    -> $OPENCODE_COMMANDS
                legacy/opencode/*       -> $OPENCODE_SKILLS
  --agy         skills/*, legacy/antigravity/* -> $AGY_DIR
  --cursor      $(target_note cursor)

With no names on a terminal, walks you through picking items.

  name ...      link these (deslop, /deslop, deslop.md all work)
  -a, --all     link every item for the chosen targets
  -l, --list    show each item and whether it's linked, per target, then exit
  -n, --dry-run print each link it would make, and change nothing
  -f, --force   if something else already has an item's name, back it up and replace it
  -h, --help    show this help

Folders can be overridden with AGENTS_SKILLS_DIR, CLAUDE_SKILLS_DIR, CLAUDE_COMMANDS_DIR,
OPENCODE_COMMANDS_DIR, OPENCODE_SKILLS_DIR and AGY_SKILLS_DIR.
EOF
}

parse_args "$@"
repo_entries

if [ $LIST = 1 ]; then
  for t in "${TARGETS[@]}"; do
    say "${B}$(target_label "$t")${N} ${D}(--$t)${N}"
    note=$(target_note "$t")
    [ -n "$note" ] && say "  ${D}$note${N}"
    for ((i = 0; i < ${#E_NAME[@]}; i++)); do
      [ "${E_TARGET[$i]}" = "$t" ] || continue
      st=$(status_of "${E_DEST[$i]}" "${E_SRCREAL[$i]}")
      case $st in installed) c=$G ;; conflict) c=$Y ;; *) c=$D ;; esac
      printf '  %-24s %-8s %s%-11s%s %s\n' "${E_NAME[$i]}" "${E_KIND[$i]}" "$c" "$(status_text "$st")" "$N" "${E_DEST[$i]}"
    done
  done
  exit 0
fi

[ ${#E_NAME[@]} -gt 0 ] || { print_target_notes; say "Nothing to link for ${TARGETS[*]}."; exit 0; }

SELECTED=()
if [ $ALL = 1 ]; then
  for ((i = 0; i < ${#E_NAME[@]}; i++)); do SELECTED+=("$i"); done
elif [ ${#WANT[@]} -gt 0 ]; then
  select_wanted
elif interactive; then
  say "${B}Link from ${D}$REPO_DIR${N}"
  say ""
  MENU_LABELS=() MENU_CHECKED=()
  for ((i = 0; i < ${#E_NAME[@]}; i++)); do
    st=$(status_of "${E_DEST[$i]}" "${E_SRCREAL[$i]}")
    MENU_LABELS+=("$(printf '%-9s %-8s %-24s %-13s %s' "${E_TARGET[$i]}" "${E_KIND[$i]}" "${E_NAME[$i]}" "($(status_text "$st"))" "$(description_of "$(desc_file "${E_KIND[$i]}" "${E_SRC[$i]}")")")")
    if [ "$st" = missing ]; then MENU_CHECKED+=(1); else MENU_CHECKED+=(0); fi
  done
  tui_select "Step 1 of 2 · Pick items to link" || { say "Cancelled, nothing changed."; exit 0; }
  for ((i = 0; i < ${#E_NAME[@]}; i++)); do
    [ "${MENU_CHECKED[$i]}" = 1 ] && SELECTED+=("$i")
  done
  [ ${#SELECTED[@]} -gt 0 ] || { say "Nothing selected, nothing changed."; exit 0; }

  if [ $DRY_RUN = 0 ]; then
    say "${B}Step 2 of 2 · Review${N}"
    conflicts=0
    for i in "${SELECTED[@]}"; do
      case $(status_of "${E_DEST[$i]}" "${E_SRCREAL[$i]}") in
        missing)   say "  ${G}link${N}     ${E_DEST[$i]}" ;;
        installed) say "  ${D}keep${N}     ${E_DEST[$i]} ${D}(already linked)${N}" ;;
        conflict)  say "  ${Y}replace${N}  ${E_DEST[$i]} ${D}(already exists)${N}"; conflicts=$((conflicts + 1)) ;;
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
  fi
else
  die "Not a terminal: name the items to link, or pass --all (see --help)"
fi

print_target_notes

if [ $DRY_RUN = 1 ]; then
  say "Dry run: nothing is changed."
  for i in "${SELECTED[@]}"; do
    case $(status_of "${E_DEST[$i]}" "${E_SRCREAL[$i]}") in
      missing)   say "  link     ${E_DEST[$i]} -> ${E_SRC[$i]}" ;;
      installed) say "  keep     ${E_DEST[$i]} -> ${E_SRC[$i]} (already linked)" ;;
      conflict)
        if [ $FORCE = 1 ]; then say "  replace  ${E_DEST[$i]} -> ${E_SRC[$i]} (backs up the existing path)"
        else say "  skip     ${E_DEST[$i]} -> ${E_SRC[$i]} (name taken; --force backs it up and replaces it)"
        fi ;;
    esac
  done
  exit 0
fi

linked=0 skipped=0 failed=0
for i in "${SELECTED[@]}"; do
  src=${E_SRC[$i]} dest=${E_DEST[$i]} label="${E_TARGET[$i]}/${E_NAME[$i]}"
  mkdir -p "$(dirname "$dest")" || { warn "  ! $label: couldn't create $(dirname "$dest")"; failed=$((failed + 1)); continue; }
  case $(status_of "$dest" "${E_SRCREAL[$i]}") in
    installed)
      say "  = $label already linked" ;;
    missing)
      if ln -s "$src" "$dest"; then say "  ${G}+${N} $label ${D}($dest)${N}"; linked=$((linked + 1))
      else warn "  ! $label: couldn't link"; failed=$((failed + 1)); fi ;;
    conflict)
      if [ $FORCE = 1 ]; then
        backup="$dest.bak.$(date +%Y%m%d%H%M%S)"
        if mv "$dest" "$backup" && ln -s "$src" "$dest"; then
          say "  ${G}+${N} $label ${D}(replaced; the old path is at $backup)${N}"; linked=$((linked + 1))
        else
          warn "  ! $label: couldn't replace $dest"; failed=$((failed + 1))
        fi
      else
        warn "  ! $label skipped: $dest already exists (--force backs it up and replaces it)"
        skipped=$((skipped + 1))
      fi ;;
  esac
done

say ""
say "Linked $linked, skipped $skipped, failed $failed."
if [ $linked -gt 0 ]; then
  say "Start a new session in each harness to pick them up (in agy, /skills reload also works)."
  say "Then run setup-agent-primitives once per harness."
fi
[ $((skipped + failed)) = 0 ]
