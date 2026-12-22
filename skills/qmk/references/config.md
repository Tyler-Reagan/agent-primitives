# QMK keyboard and keymap configuration

Checked against qmk_firmware docs and the vial-qmk tree, 2026-12. Removed APIs and Vial lag: `changes.md`.

## Where settings go

| Level | File | Holds |
|---|---|---|
| Keyboard | `keyboard.json` | MCU, bootloader, matrix pins, diode direction, USB ids, `split`, `features`, `layouts` (generates the `LAYOUT*` macros), `host.default.nkro` |
| Keyboard | `config.h` | Only what keyboard.json can't express (driver pins, `SERIAL_USART_*`) |
| Keyboard | `rules.mk` | Only non-data-driven build options; QMK lint flags an empty one |
| Keymap | `keymap.c` or `keymap.json` | Layers; keymap.json can also carry `config` (same schema as keyboard.json) |
| Keymap | `config.h`, `rules.mk` | Tapping term, Vial UID, `VIA_ENABLE`/`VIAL_ENABLE`, features only this keymap uses |

`keyboard.json` is the build marker. An `info.json` in the same folder is an error ("Invalid info.json location"); `info.json` files in parent folders are merged in (shared settings for several revisions). To consolidate, move the keys into keyboard.json (`qmk migrate -kb <kb>` moves legacy config.h/rules.mk settings into the JSON); deleting info.json loses whatever it held.

`config.h` beats keyboard.json where both set something (`MATRIX_ROWS`/`MATRIX_COLS` → "the config.h values win"), so stale defines silently override the JSON.

## keyboard.json essentials

```json
{
  "keyboard_name": "TOTEM", "manufacturer": "GEIST",
  "usb": {"vid": "0x3A3C", "pid": "0x0002", "device_version": "0.3.0"},
  "processor": "RP2040", "bootloader": "rp2040",
  "matrix_pins": {"rows": ["GP26", "GP27", "GP28", "GP29"], "cols": ["GP6", "GP7", "GP3", "GP4", "GP2"]},
  "diode_direction": "COL2ROW",
  "split": {"enabled": true, "serial": {"driver": "vendor"}},
  "features": {"extrakey": true, "bootmagic": true},
  "layouts": {"LAYOUT": {"layout": [{"matrix": [0, 0], "x": 1, "y": 1.4}]}}
}
```

Split matrices: rows in `matrix_pins` are per half; QMK doubles them (TOTEM: 4 rows per half, `matrix_size` 8×5), so right-half keys use rows 4–7.

## Splits

- Handedness: `EE_HANDS` (stored in EEPROM, set once per half with `qmk flash -bl <target>`: `uf2-split-left/right` (RP2040 and other UF2), `avrdude-split-left/right` (Caterina Pro Micro), `dfu-split-left/right` (AVR DFU, Elite-C), `dfu-util-split-left/right` (ARM DFU)), `MASTER_LEFT` (default), `MASTER_RIGHT`, or a handedness pin.
- Transport: `serial.driver` `bitbang` (default, AVR-friendly), `usart` (STM32 half/full duplex), `vendor` = RP2040 PIO. Full duplex needs TX of one half wired to RX of the other; if the PCB wires TX↔TX (TOTEM), `#define SERIAL_USART_PIN_SWAP` swaps them on the master (supported on RP2040 PIO and some STM32).
- Half-duplex on RP2040 PIO needs no pull-up; on STM32 it needs an external 1.5–8.2 kΩ pull-up.
- ARM boards use `SPLIT_USB_DETECT` automatically; if both halves end up as slave (no host), add `SPLIT_WATCHDOG_ENABLE`.
- Sync extras: `SPLIT_LAYER_STATE_ENABLE`, `SPLIT_MODS_ENABLE`, `SPLIT_LED_STATE_ENABLE`, `SPLIT_WPM_ENABLE`, `SPLIT_OLED_ENABLE`, or in JSON `split.transport.sync.{layer_state,modifiers,indicators,oled,...}`.

## VIA and Vial

- VIA: `VIA_ENABLE = yes` in the keymap's `rules.mk`. From the 2026-08-30 cycle VIA is moving to a community module maintained by the VIA team; the feature flag still works during the transition.
- Vial is a fork (`vial-kb/vial-qmk`): `VIAL_ENABLE = yes` + `VIA_ENABLE = yes` in the keymap `rules.mk`, `keymaps/<km>/vial.json` (compiled into the firmware), `VIAL_KEYBOARD_UID` (8 bytes, `python3 util/vial_generate_keyboard_uid.py`) and `VIAL_UNLOCK_COMBO_ROWS`/`_COLS` (matrix positions) in the keymap `config.h`, or `VIAL_INSECURE = yes` to skip unlocking.
- `builddefs/build_vial.mk` turns on by default: QMK Settings, tap dance, combos, caps word, key overrides, layer lock, repeat key, auto shift, `CHORDAL_HOLD`, `TAPPING_TERM_PER_KEY`, and defines `NO_DEBUG`. Set `X_ENABLE = no` in the keymap `rules.mk` to win back flash.
- `DYNAMIC_KEYMAP_LAYER_COUNT` (default 4) is how many layers VIA/Vial can edit; each costs EEPROM.

## User config repo pattern

A personal repo holding `keyboards/<kb>` files synced into a QMK (or vial-qmk) checkout by a Makefile, then `qmk compile -kb <kb> -km <km>` there. The sync writes into the QMK checkout; check what it copies before running it. QMK's supported alternative is External Userspace (`qmk_userspace` template, `qmk config user.overlay_dir=<repo>`, `qmk userspace-add`), which builds keymaps from your repo without copying.
