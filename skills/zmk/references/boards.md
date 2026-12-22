# ZMK board IDs

The `board:` value in `build.yaml`. On ZMK main (HWMv2) the form is `<board>[@<revision>]/<soc>[/<variant>]`, and every ZMK-tree board needs the `zmk` variant. Legacy v0.3 names and the conversion table are in `version-state.md`.

## Common boards on ZMK main (checked against the pinned SHA 9917e2f, 2026-12)

| Hardware | ID | Notes |
|---|---|---|
| nice!nano v2 | `nice_nano//zmk` = `nice_nano/nrf52840/zmk` | default revision 2.0.0; both forms built locally |
| nice!nano v1 | `nice_nano@1.0.0//zmk` | v1 is also nRF52840; it differs by revision, not SoC |
| Seeed XIAO nRF52840 (BLE) | `xiao_ble//zmk` = `xiao_ble/nrf52840/zmk` | both forms built locally |
| Seeed XIAO RP2040 | `xiao_rp2040//zmk` | |
| nRFMicro 1.3 | `nrfmicro/nrf52840/zmk` or `nrfmicro/nrf52833/zmk` | multi-SoC: qualifier required |
| SparkFun Pro Micro RP2040 | `sparkfun_pro_micro_rp2040//zmk` | |
| BlueMicro840 | `bluemicro840//zmk` | |

Where to confirm an ID: `app/boards/<vendor>/<board>/board.yml` (variants) and `app/module/boards/<vendor>/<board>/board.yml` (SoCs, revisions) in the zmk repo at your pin. A board from upstream Zephyr that ZMK has not extended has no `zmk` variant; ZMK adds defaults for those in `app/boards/extensions/`, and a module can add its own under `<board_root>/boards/extensions/<board_dir>/`.

## Board-specific shield files

A shield can carry per-board overlays/confs under `boards/shields/<shield>/boards/`, named after the normalised target: `nice_nano_nrf52840_zmk.overlay`, revision-specific `nice_nano_nrf52840_zmk_2_0_0.overlay`, and for single-SoC boards the SoC may be left out (`xiao_ble_zmk.overlay` is picked up for `xiao_ble/nrf52840/zmk`). A file named after a v0.3 board ID matches nothing on main: the shield builds but pins or the display are dead. The build log lists every file actually used (`-- Found devicetree overlay: ...`, `-- ZMK Config Kconfig: ...`); check there before guessing.

## Special targets

- `shield: settings_reset` on the same board clears bonds, split pairing and Studio keymap changes. Its Bluetooth is off, so the keyboard disappears from host lists until real firmware is flashed again. Keep one in every `build.yaml`.
- `snippet: zmk-usb-logging` on a debug target enables logging over USB CDC ACM (`zmk-debug` covers reading it).
