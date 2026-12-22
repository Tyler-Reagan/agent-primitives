# QMK debug runbook

Symptom → check → fix. Checked against `qmk_firmware` docs and `vial-qmk` source, 2026-12.

## First moves

- `python3 scripts/qmk_check.py <kb dir> --qmk-home <tree>` runs static checks, `qmk lint`, `qmk doctor -n`, diffs synced files, and verifies `git status` is unchanged.
- `qmk compile -kb <kb> -km <km>`: read the first `error:` line, and verify the file it names is the copy you edited.

## Compile errors

| Text | Cause | Fix |
|---|---|---|
| `too many/few arguments ... LAYOUT` / `macro "LAYOUT" requires N arguments` | Layer arg count ≠ layout | `qmk_check.py` names the layer |
| `'KC_XXX' undeclared` | Typo or removed alias (RGB/mouse, 2025-08) | `keymap.md`, `changes.md` |
| `implicit declaration of function 'setPinOutput'` (`writePinHigh`, `readPin`) | Arduino GPIO names removed (2026-02) | `gpio_set_pin_output()` etc. |
| `'isLeftHand' undeclared` | Removed (2026-05) | `is_keyboard_left()` |
| `'tap_dance_action_t' has no member named 'state'` | Tap-dance state moved (2025-11) | `tap_dance_get_state(QK_TAP_DANCE_GET_INDEX(keycode))` |
| `'qk_tap_dance_action_t' undeclared` | Old name | `tap_dance_action_t` |
| `'TD' undeclared` / `'combo_t' undeclared` | Feature disabled | `TAP_DANCE_ENABLE` / `COMBO_ENABLE = yes` |
| `'VIAL_KEYBOARD_UID' undeclared` / `vial.json` not found | Missing Vial files | Keymap `config.h` UID, `keymaps/<km>/vial.json` |
| `The firmware is too large! N/M (X bytes over)` | Flash full (AVR 28 KB) | `LTO_ENABLE = yes`; disable `CONSOLE_ENABLE`, `COMMAND_ENABLE`, `MOUSEKEY_ENABLE`, unused Vial defaults (`KEY_OVERRIDE_ENABLE = no`, `QMK_SETTINGS = no`); reduce `DYNAMIC_KEYMAP_LAYER_COUNT` |
| `Invalid info.json location detected` | `info.json` beside `keyboard.json` | Merge into `keyboard.json` |
| `Build marker "keyboard.json" not found` | Old `info.json`-only keyboard | Rename/merge into `keyboard.json` |

Works on upstream QMK but fails on Vial (or vice versa): compare `ls docs/ChangeLog | tail -1` in both trees (`changes.md`).

## Flashing by bootloader

| `bootloader` | Enter | Flash |
|---|---|---|
| `rp2040` (UF2) | Double-tap reset within `RP2040_BOOTLOADER_DOUBLE_TAP_RESET_TIMEOUT` (default 200 ms), hold BOOT on plug-in, or `QK_BOOT` | Copy `.uf2` to `RPI-RP2`, or `qmk flash` |
| `caterina` (Pro Micro) | Short RST to GND (some clones: twice within 750 ms) | Start `qmk flash` first (~7 s window) |
| `atmel-dfu` (Elite-C) | Reset | `qmk flash` → `dfu-programmer` |
| `stm32-dfu` | BOOT0 high + reset | `qmk flash` → `dfu-util` |

- Linux udev missing: `sudo cp util/udev/50-qmk.rules /etc/udev/rules.d/` and reload.
- Drops into `RPI-RP2` on every power-up: lower `RP2040_BOOTLOADER_DOUBLE_TAP_RESET_TIMEOUT`.
- Flashed wrong MCU/bootloader: enter bootloader via hardware BOOT/RST pins and re-flash.

## Split

| Symptom | Cause | Fix |
|---|---|---|
| Other half dead | Transport mismatch: TX/RX vs `SERIAL_USART_PIN_SWAP`, wrong `serial.driver` (RP2040 = `vendor`), half-duplex STM32 without pull-up | Match `config.md` "Splits" to PCB |
| Both halves act as one side | `EE_HANDS` unset or wiped by `EE_CLR` | Flash each half alone with `-bl uf2-split-left` / `-right` |
| Works only with USB in one side | `MASTER_LEFT` handedness | Switch to `EE_HANDS` or plug into master |
| Halves stop talking with no host | Both slave under `SPLIT_USB_DETECT` | `SPLIT_WATCHDOG_ENABLE` |
| Layer/mod RGB or OLED only on one half | State not synced | `SPLIT_LAYER_STATE_ENABLE`, `SPLIT_MODS_ENABLE`, ... |

Never hot-plug a TRRS/TRS cable with either half powered.

## Vial

| Symptom | Fix |
|---|---|
| Vial doesn't see board | `VIA_ENABLE` + `VIAL_ENABLE` in keymap `rules.mk`; USB serial is `vial:f64c2b3c` |
| Layout drawn wrong | `vial.json` matrix/layout doesn't match `keyboard.json` |
| Can't edit, asks to unlock | Hold `VIAL_UNLOCK_COMBO_*` keys; fix matrix coords or set `VIAL_INSECURE = yes` |
| `config.h` tapping changes ignored | QMK Settings in EEPROM override defines |
| Keymap edits lost after flashing | Expected: random `BUILD_ID` changes VIA EEPROM magic and resets dynamic keymap/macros (not QMK Settings). Save `.vil` before flashing or move edits to `keymap.c` |

## Debug output

`CONSOLE_ENABLE = yes`, `debug_enable = true` in `keyboard_post_init_user`, then `qmk console`. Vial builds define `NO_DEBUG` (silences `dprintf`); use `uprintf`.
