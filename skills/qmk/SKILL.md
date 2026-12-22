---
name: qmk
description: QMK and Vial keyboard config, keymaps, ASCII layer diagrams, static checks, and troubleshooting. Use for keyboard.json, config.h, rules.mk, keymap.c/json, layer diagrams, mod-tap/home-row mods, tap dance, combos, splits, VIA/Vial, compile errors, bootloader flashing, or qmk lint/doctor.
license: MIT
---

# QMK

## Start here

1. Identify which tree builds the firmware (upstream QMK vs `vial-qmk`) and its newest `docs/ChangeLog/` entry — Vial lags upstream by over a year (`references/changes.md`), so version lag explains many "undeclared" errors.
2. Run `python3 scripts/qmk_check.py <keyboard dir>` (JSON placement, per-layer `LAYOUT` arg counts, removed APIs, misplaced flags, Vial placeholders). Add `--qmk-home <tree>` to also run read-only `qmk lint` and `qmk doctor -n`, diff your folder against the tree's copy, and verify `git status` is unchanged.
3. For compile errors, run `qmk compile -kb <kb> -km <km>` and read the **first** `error:` line.
4. Read the reference for the task.

| Task | Read |
|---|---|
| `keyboard.json` vs `config.h` vs `rules.mk`, splits, VIA/Vial, user repos | `references/config.md` |
| `keymap.c`/`keymap.json`, hold-tap tuning, tap dance, combos, keycodes | `references/keymap.md` |
| Breaking changes, removed/renamed APIs, Vial lag | `references/changes.md` |
| Box-drawing ASCII layer diagrams in `keymap.c` | `references/diagram.md` |
| Compile errors, flashing by bootloader, split/Vial/console debugging | `references/debug.md` |

Ask the user in one form when several answers are needed (keyboard path, tree, MCU/split, layout, Vial, home-row mods).

## Gotchas

- **`MT()`/`LT()` keep only 8 bits of the tap keycode.** `MT(MOD_LSFT, KC_LPRN)` compiles and types `9`. Shifted or quantum taps need `process_record_user`.
- **`info.json` next to `keyboard.json` is an error**; `info.json` in parent folders is merged. Merge keys into `keyboard.json` instead of deleting `info.json`.
- **`config.h` wins over `keyboard.json`.** Stale `MATRIX_ROWS`, pin, or split defines silently override JSON.
- **The copy you edit may not be the copy that builds.** A sync Makefile copies a personal repo into the QMK tree; `qmk_check.py --qmk-home` lists files that differ.
- **Vial EEPROM & defaults:** a new Vial build gets a random `BUILD_ID` that resets dynamic keymaps/macros to `keymap.c` (save a `.vil` first). QMK Settings survive and keep overriding `config.h` tap-hold defines until EEPROM reset. `EE_CLR` wipes everything, including `EE_HANDS` handedness (re-flash with `-bl uf2-split-left/right` if halves swap).
- **Vial enables tap dance, combos, caps word, key overrides, repeat key, layer lock, auto shift, and `NO_DEBUG` by default** (`builddefs/build_vial.mk`). Out of flash: disable unused ones (`X_ENABLE = no`). `NO_DEBUG` silences `dprintf`/`qmk console`; use `uprintf`.
- **`VIA_ENABLE`/`VIAL_ENABLE` belong in the keymap's `rules.mk`**, not keyboard level. Media keys need `EXTRAKEY_ENABLE = yes` / `features.extrakey`.
- **Flashing & hardware:** `qmk doctor` without `-n` may offer to modify files; Pro Micro (Caterina) stays in bootloader ~7 s (start `qmk flash` first); RP2040 double-tap timeout is in ms (too long boots straight to `RPI-RP2`); **never hot-plug a TRRS cable**.

## Anti-Patterns

- DO NOT count `LAYOUT` args by hand; check per layer against `keyboard.json` (`qmk_check.py`).
- DO NOT run the user's sync/compile Makefile targets without asking, or press `EE_CLR` as a first fix for Vial trouble.
- DO NOT apply a current QMK changelog fix to a Vial build without checking Vial's `docs/ChangeLog/`.
- DO NOT leave an all-zero `VIAL_KEYBOARD_UID`, or state QMK API facts without the cycle date or tree checked.
