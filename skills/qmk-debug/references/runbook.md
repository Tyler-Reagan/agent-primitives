# QMK debug runbook

Symptom → check → fix. Checked against qmk_firmware docs and vial-qmk source, 2026-12. Config facts: the qmk skill's references.

## First moves

- `qmk doctor -n`: toolchain, udev, submodules; `-n` answers no to every fix prompt so it changes nothing.
- `qmk lint -kb <kb> [-km <km>]` from the QMK home: keyboard.json schema errors, misplaced files, empty `rules.mk`, `info.json` next to `keyboard.json`, license headers. Read-only (verified: the tree's `git status` is unchanged).
- `python3 ../qmk/scripts/qmk_check.py <kb dir> --qmk-home <tree>` (path from this skill's folder) runs both plus the static checks.
- `qmk compile -kb <kb> -km <km>`; read the first `error:` line, then check that the file it names is the one you edited (synced copies drift).

## Compile errors

| Text | Cause | Fix |
|---|---|---|
| `too many/few arguments ... LAYOUT` / `macro "LAYOUT" requires N arguments` | One layer's arg count ≠ the layout | `qmk_check.py` names the layer |
| `'KC_XXX' undeclared` | Typo, or a name removed in a newer cycle (RGB/mouse aliases, 2025-08) | qmk skill `references/keycodes.md`, `references/changes.md` |
| `implicit declaration of function 'setPinOutput'` (or `writePinHigh`, `readPin`) | Arduino GPIO names removed (2026-02) | `gpio_set_pin_output()` etc. |
| `'isLeftHand' undeclared` | Removed (2026-05) | `is_keyboard_left()` |
| `'tap_dance_action_t' has no member named 'state'` | Tap-dance state moved (2025-11) | `tap_dance_get_state(QK_TAP_DANCE_GET_INDEX(keycode))` |
| `'qk_tap_dance_action_t' undeclared` | Old name | `tap_dance_action_t` |
| `'TD' undeclared` / `'combo_t' undeclared` | Feature off | `TAP_DANCE_ENABLE`/`COMBO_ENABLE = yes` (Vial has both on by default) |
| `'VIAL_KEYBOARD_UID' undeclared` / vial.json not found | Vial keymap missing its pieces | Keymap `config.h` UID, `keymaps/<km>/vial.json` |
| `The firmware is too large! N/M (X bytes over)` | Flash full (AVR 28 KB) | `LTO_ENABLE = yes`; turn off `CONSOLE_ENABLE`, `COMMAND_ENABLE`, `MOUSEKEY_ENABLE`, unused Vial defaults (`KEY_OVERRIDE_ENABLE = no`, `QMK_SETTINGS = no`); fewer `DYNAMIC_KEYMAP_LAYER_COUNT` |
| `Invalid info.json location detected` | `info.json` beside `keyboard.json` | Merge into keyboard.json |
| `Build marker "keyboard.json" not found` | Old info.json-only keyboard | Rename/merge into keyboard.json |

Code that compiles on upstream QMK and fails on Vial (or the reverse) is usually version lag: compare `ls docs/ChangeLog | tail -1` in both trees.

## Flashing by bootloader

| `bootloader` | Enter | Flash |
|---|---|---|
| `rp2040` (UF2) | Double-tap reset within `RP2040_BOOTLOADER_DOUBLE_TAP_RESET_TIMEOUT` (ms, default 200), hold BOOT while plugging in, or `QK_BOOT` | Copy `.uf2` to `RPI-RP2`, or `qmk flash` |
| `caterina` (Pro Micro) | Short RST to GND (some clones: twice within 750 ms) | Start `qmk flash` first; it polls for the port and runs avrdude. The bootloader stays only ~7 s |
| `atmel-dfu` (Elite-C) | Reset | `qmk flash` → dfu-programmer |
| `stm32-dfu` | BOOT0 high + reset | `qmk flash` → dfu-util |

- Linux: the device isn't seen without udev rules: `sudo cp util/udev/50-qmk.rules /etc/udev/rules.d/` then reload; `qmk doctor` reports missing rules.
- A board that drops into the bootloader on every power-up: `RP2040_BOOTLOADER_DOUBLE_TAP_RESET_TIMEOUT` set so long that plugging in looks like a double tap; lower it.
- Board flashed with firmware for the wrong MCU/bootloader: enter the bootloader by hardware (BOOT/RST pins) and flash the right one.

## Split

| Symptom | Cause | Fix |
|---|---|---|
| Other half dead | Transport mismatch: TX/RX wiring vs `SERIAL_USART_PIN_SWAP`, wrong `serial.driver` (RP2040 = `vendor`), half-duplex STM32 without pull-up | Match the qmk skill's `references/config.md` "Splits" to the PCB |
| Both halves act as one side | `EE_HANDS` never set, or erased by `EE_CLR` | Flash each half alone with `-bl uf2-split-left` / `-right` |
| Works only when USB is in one side | Handedness by `MASTER_LEFT`; USB on the right | `EE_HANDS`, or plug into the master |
| Halves stop talking, no host attached | Both slave under `SPLIT_USB_DETECT` | `SPLIT_WATCHDOG_ENABLE` |
| Layer/mod RGB or OLED only on one half | State not synced | `SPLIT_LAYER_STATE_ENABLE`, `SPLIT_MODS_ENABLE`, ... |

Never plug or unplug a TRRS/TRS cable with either half powered; it can destroy a controller.

## Vial

| Symptom | Fix |
|---|---|
| Vial doesn't see the board | `VIA_ENABLE` + `VIAL_ENABLE` in the keymap `rules.mk`; serial number is `vial:f64c2b3c` in Vial builds |
| Layout drawn wrong | `vial.json` matrix/layout doesn't match keyboard.json |
| Can't edit, asks to unlock | Hold the `VIAL_UNLOCK_COMBO_*` keys; wrong positions → fix the matrix coordinates or build with `VIAL_INSECURE = yes` |
| config.h tapping changes ignored | QMK Settings in EEPROM override defines |
| Keymap edits lost after flashing a new build | Expected: `via_init` resets the dynamic keymap and macros when the EEPROM magic changes, and vial-qmk makes a random `BUILD_ID` per build (upstream VIA uses the build date). Save a `.vil` in Vial before flashing and load it after, or move the edits into `keymap.c`. QMK Settings are not reset by this |

## Debug output

`CONSOLE_ENABLE = yes`, `debug_enable = true` in `keyboard_post_init_user`, then `qmk console`. Vial builds define `NO_DEBUG`, so `dprintf` prints nothing there; use `uprintf`.
