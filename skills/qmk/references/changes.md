# QMK breaking changes that bite existing keymaps (checked 2026-12)

Source: `docs/ChangeLog/<date>.md` in qmk/qmk_firmware. QMK merges breaking changes four times a year (late Feb, May, Aug, Nov). `scripts/qmk_check.py` greps for the removed names below.

| Cycle | Change | Do instead |
|---|---|---|
| 2025-08-31 | Deprecated RGB and mouse keycode aliases removed | Names from the current RGB Lighting / RGB Matrix / Mouse Keys docs |
| 2025-08-31 | `DEFAULT_FOLDER` removed; `rules.mk` is pure configuration and `keyboard.json` marks build targets | Name the folder that holds `keyboard.json` (`vendor/kb/rev1`) |
| 2025-11-30 | Tap-dance state moved out of `tap_dance_action_t` | `tap_dance_get_state(QK_TAP_DANCE_GET_INDEX(keycode))`, use `->` |
| 2025-11-30 | New: Speculative Hold for mod-taps | `#define SPECULATIVE_HOLD` |
| 2026-02-22 | Arduino-style GPIO macros removed (`setPinOutput`, `writePinHigh`, `readPin`, ...) | `gpio_set_pin_output()`, `gpio_write_pin_high()`, `gpio_read_pin()` |
| 2026-05-31 | `isLeftHand` removed | `is_keyboard_left()` (split_util.h) |
| 2026-05-31 | `FORCE_NKRO` / `usb.force_nkro` removed | `host.default.nkro: true` in keyboard.json/keymap.json, or `#define NKRO_DEFAULT_ON true` |
| 2026-08-30 | VIA moving to a community module maintained by the VIA team (deprecation notice) | Keep `VIA_ENABLE` for now; follow the VIA module docs when the old path is removed |
| 2026-08-30 | `VIA_EEPROM_CUSTOM_CONFIG_SIZE` migrated | `EECONFIG_KB_DATA_SIZE` |
| 2026-08-30 | EXTRAKEY's System Control usage range narrowed (some hosts saw a gamepad) | Widen only if needed: `SYSTEM_CONTROL_USAGE_MINIMUM 0x0001`, `..._MAXIMUM 0x00B7` |

Older but still common in copied keymaps: `COMBO_COUNT` (gone; QMK sizes `key_combos`), `qk_tap_dance_action_t` (renamed `tap_dance_action_t`), `RESET` (now `QK_BOOT`).

## Vial lags upstream

vial-kb/vial-qmk (branch `vial`, last commit 2026-07-26 as of 2026-12) contains QMK through the **2025-05-25** cycle only: its newest entry is `docs/ChangeLog/20250525.md`. So in Vial:

- the old Arduino GPIO names, `isLeftHand`, `FORCE_NKRO` and the old tap-dance state still compile;
- `SPECULATIVE_HOLD` and anything newer do not exist;
- code written for current QMK can fail in Vial and the reverse.

Check what a tree contains with `ls docs/ChangeLog | tail -1` in it before applying a change from this table.
