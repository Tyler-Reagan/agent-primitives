---
name: qmk-debug
description: Symptom-to-fix runbook for QMK and Vial firmware problems, with read-only qmk lint/doctor checks. Use when "qmk compile" fails ("too many arguments to LAYOUT", "undeclared", "implicit declaration of setPinOutput", "The firmware is too large", "Invalid info.json location"), when flashing fails or the board won't enter the bootloader (RP2040, Pro Micro/Caterina, DFU, STM32), when split halves don't talk or both act as one side, when Vial won't connect or forgets edits after flashing, when keys or media keys do nothing, or when the user asks "why won't my QMK keymap build", "qmk console shows nothing" or "is this a Vial version problem". For writing configs and keymaps, use qmk.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan)
  version: "2.0.0"
  domain: keyboard-firmware
  triggers: qmk compile error, LAYOUT arguments, firmware too large, qmk flash failed, bootloader, rp2040, caterina, dfu, udev, split not working, EE_HANDS, vial not connecting, vial edits lost, qmk console, qmk lint, qmk doctor
  role: diagnostic
  scope: troubleshooting
  output-format: text
  related-skills: qmk, keymap-diagram
---

# QMK debug

## Method

1. Find which tree builds the firmware (upstream QMK, vial-qmk) and its newest `docs/ChangeLog/` entry; many "it says undeclared" errors are version lag between the docs the user read and the tree they build.
2. Run `python3 ../qmk/scripts/qmk_check.py <keyboard dir> --qmk-home <tree>` (path from this skill's folder; `qmk` is the sibling skill). It runs the static checks, `qmk lint`, `qmk doctor -n`, and confirms the tree was not modified.
3. Compile with `qmk compile -kb <kb> -km <km>` and take the first `error:` line.
4. Match it in `references/runbook.md` (compile, flashing by bootloader, split, Vial, debug output) and fix.

## Gotchas

- **The copy you edit may not be the copy that builds.** A sync Makefile copies a personal repo into the QMK tree; `qmk lint`/`compile` read the tree's copy. `qmk_check.py --qmk-home` lists the files that differ.
- **A new Vial build wipes Vial keymap edits.** Each vial-qmk build gets a random `BUILD_ID`, which changes VIA's EEPROM magic, so the dynamic keymap and macros reset to `keymap.c`. Save a `.vil` first. QMK Settings survive and keep overriding `config.h` tap-hold defines.
- **`qmk doctor` without `-n` may offer to change things** (submodules, udev); run it with `-n` when you only want the report.
- **Pro Micro (Caterina) stays in the bootloader ~7 s.** Start `qmk flash` first, then reset the board.
- **RP2040 double-tap timeout is in milliseconds** (default 200). Set too long, every plug-in looks like a double tap and the board boots into `RPI-RP2`.
- **`EE_HANDS` lives in EEPROM**; `EE_CLR` or a wear-leveling format can drop it, and then both halves act as one side until each is re-flashed with `-bl uf2-split-left/right`.
- **Vial builds define `NO_DEBUG`**, so `dprintf` and `qmk console` stay silent; use `uprintf` or debug on a non-Vial keymap.
- **Never hot-plug a TRRS cable**: it can kill a controller.

## Anti-Patterns

- DO NOT run the user's Makefile targets that sync into or compile in their QMK tree without asking; use `qmk lint`/`qmk_check.py` first.
- DO NOT press `EE_CLR` as a first fix for Vial trouble; it also wipes handedness and Vial edits.
- DO NOT fix a Vial build with an API from a QMK cycle Vial doesn't have.
