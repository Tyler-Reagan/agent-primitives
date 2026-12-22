# New QMK / Vial keymap

Templates: `../assets/keymap.c` (38-key TOTEM layout), `../assets/config.h`, `../assets/rules.mk` (keymap level).

## Ask first, in one form

1. **Q1 Keyboard path** in the QMK tree (`geigeigeist/totem`, `crkbd/rev1`); `qmk list-keyboards | grep <name>`. Which tree: upstream QMK or vial-qmk?
2. **Q2 MCU and split**: RP2040/STM32/AVR; unibody or split; how handedness is set (`EE_HANDS` or `MASTER_LEFT`).
3. **Q3 Layout macro and key count**: from the keyboard's `keyboard.json` `layouts`, not a guess.
4. **Q4 Vial?** Adds `VIA_ENABLE`/`VIAL_ENABLE`, `vial.json`, a real UID and an unlock combo.
5. **Q5 Home-row mods?** Adds mod-tap aliases and tap-hold defines.
6. **Where the keymap lives**: in the QMK tree, a External Userspace repo, or a personal repo synced by a Makefile.

## Rules when filling the templates

- Arg count per layer = the layout's key count (Q3). Run `scripts/qmk_check.py <keyboard dir>` after editing.
- Base layer: `XXXXXXX` for unused positions. Other layers: `_______` for keys the layer doesn't change, so they fall through.
- Vial: generate the UID; pick unlock-combo positions as `{row, ...}`/`{col, ...}` matrix coordinates from keyboard.json (split right-half rows are offset by the half's row count). Copy `vial.json` from the keyboard's existing `keymaps/vial/` when there is one.
- Home-row mods: start at `TAPPING_TERM 200` + `PERMISSIVE_HOLD`; on plain QMK add `CHORDAL_HOLD` and `FLOW_TAP_TERM 150` (Vial already has `CHORDAL_HOLD` on).

## Build and first flash

```sh
qmk compile -kb <kb> -km <km>                       # from the QMK home
qmk flash -kb <kb> -km <km> -bl uf2-split-left      # EE_HANDS: once per half, that half plugged in alone
qmk flash -kb <kb> -km <km> -bl uf2-split-right
```

After handedness is stored, the same `.uf2` goes on both halves. With a sync Makefile, read what it copies into the QMK tree before running it.
