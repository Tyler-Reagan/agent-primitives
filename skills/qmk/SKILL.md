---
name: qmk
description: QMK and Vial keyboard configuration and keymaps, with a script that checks a keyboard folder (layout argument counts per layer, keyboard.json/info.json placement, APIs removed by recent QMK releases) and can run qmk lint read-only. Covers keyboard.json, config.h, rules.mk, keymap.c and keymap.json, mod-tap/layer-tap and home-row mods, tap dance, combos, splits, VIA vs Vial, userspace and new keymaps. Use when the user edits a keymap.c, keyboard.json or rules.mk, asks "how do I set up home row mods in QMK", "add Vial to my keyboard", "what changed in QMK", "is this still valid in QMK", "MT with a shifted key", "set up a new QMK keymap", or mentions EE_HANDS, TAPPING_TERM, Vial or VIA. For compile errors, flashing or split communication failures, use qmk-debug.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan)
  version: "2.0.0"
  domain: keyboard-firmware
  triggers: qmk, keymap.c, keymap.json, keyboard.json, rules.mk, config.h, vial, via, home row mods, mod-tap, tap dance, combos, EE_HANDS, TAPPING_TERM, new qmk keymap, qmk userspace
  role: specialist
  scope: implementation
  output-format: code
  related-skills: qmk-debug, keymap-diagram
---

# QMK

## Start here

1. `python3 scripts/qmk_check.py <keyboard dir>`: json placement, per-layer `LAYOUT` arg counts for every `keymaps/*/keymap.c|json`, removed APIs, misplaced feature flags, Vial placeholders. Add `--qmk-home <QMK or vial-qmk checkout>` to run `qmk lint` and `qmk doctor -n` against that tree; it lints the copy *in that tree* and reports which files differ from your folder, and verifies the tree's `git status` did not change.
2. Know which tree builds the firmware: upstream QMK or vial-qmk. Vial lags upstream by over a year (`references/changes.md`), so a fix from current QMK docs may not exist there.
3. Read the reference for the task.

| Task | Read |
|---|---|
| keyboard.json vs config.h vs rules.mk, splits, VIA/Vial, user repos | `references/config.md` |
| keymap.c/keymap.json, hold-tap tuning, tap dance, combos | `references/keymap.md`, `references/keycodes.md` |
| What QMK removed or renamed, Vial lag | `references/changes.md` |
| New keymap | `references/new-config.md`, templates in `assets/` |

Ask the user in one form when several answers are needed (keyboard path, tree, MCU/split, layout, Vial, home-row mods).

## Gotchas

- **`MT()`/`LT()` keep only 8 bits of the tap keycode.** `MT(MOD_LSFT, KC_LPRN)` compiles and types `9`. Shifted or quantum taps need `process_record_user`.
- **`info.json` next to `keyboard.json` is an error**, while `info.json` in parent folders is merged. Merge the keys into keyboard.json; deleting info.json drops its settings.
- **config.h wins over keyboard.json** (QMK logs "the config.h values win"). Stale `MATRIX_ROWS`, pin or split defines silently override the JSON.
- **Vial stores QMK Settings in EEPROM.** Tapping term and friends changed in the Vial app override `config.h` until EEPROM is reset. `EE_CLR` formats the whole EEPROM: Vial keymap edits go, and `EE_HANDS` handedness can too (if the halves swap afterwards, re-flash each with `-bl uf2-split-left/right`).
- **Vial enables tap dance, combos, caps word, key overrides, repeat key, layer lock, auto shift and `NO_DEBUG` by default** (vial-qmk `builddefs/build_vial.mk`). Out of flash on Vial: turn the unused ones off with `X_ENABLE = no`.
- **`VIA_ENABLE`/`VIAL_ENABLE` belong in the keymap's `rules.mk`.** At keyboard level every keymap of the board needs VIA/Vial to build.
- **Media keys need EXTRAKEY** (`features.extrakey` or `EXTRAKEY_ENABLE = yes`); without it they compile and send nothing.
- **The user's sync Makefile writes into the QMK checkout.** Read it before running; `qmk lint -kb` against the checkout is read-only.

## Anti-Patterns

- DO NOT count `LAYOUT` args by hand or by commas in the whole file; count per layer against keyboard.json (`qmk_check.py`).
- DO NOT apply a change from the current QMK changelog to a Vial keymap without checking the Vial tree has it.
- DO NOT leave the all-zero `VIAL_KEYBOARD_UID`.
- DO NOT state QMK API facts without the cycle date or tree you checked.

Compile errors, flashing, split communication and Vial connection problems belong to **qmk-debug**; ASCII layer diagrams to **keymap-diagram**.
