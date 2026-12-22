# ZMK boards and shields

## Board IDs on ZMK main (HWMv2, checked at SHA 9917e2f, 2026-12)

Form: `<board>[@<revision>]/<soc>[/<variant>]`. Every ZMK-tree board needs the `zmk` variant. Legacy v0.3 IDs and conversion table: `version-state.md`.

| Hardware | ID | Notes |
|---|---|---|
| nice!nano v2 | `nice_nano//zmk` = `nice_nano/nrf52840/zmk` | default rev 2.0.0; both forms build |
| nice!nano v1 | `nice_nano@1.0.0//zmk` | also nRF52840; differs by revision |
| Seeed XIAO nRF52840 | `xiao_ble//zmk` = `xiao_ble/nrf52840/zmk` | both forms build |
| Seeed XIAO RP2040 | `xiao_rp2040//zmk` | |
| nRFMicro 1.3 | `nrfmicro/nrf52840/zmk` or `nrfmicro/nrf52833/zmk` | multi-SoC: qualifier required |
| SparkFun Pro Micro RP2040 | `sparkfun_pro_micro_rp2040//zmk` | |
| BlueMicro840 | `bluemicro840//zmk` | |

Confirm IDs in `app/boards/<vendor>/<board>/board.yml` (variants) and `app/module/boards/<vendor>/<board>/board.yml` (SoCs, revisions). Upstream Zephyr boards without a `zmk` variant get defaults in `app/boards/extensions/`.

## Board-specific shield files

Per-board overlays/confs live under `boards/shields/<shield>/boards/`, named after the normalised target: `nice_nano_nrf52840_zmk.overlay` (or `..._2_0_0.overlay`; single-SoC boards may omit the SoC, e.g. `xiao_ble_zmk.overlay`). A v0.3-named file matches nothing on main — check `-- Found devicetree overlay:` in the build log.

## Shields and stacking

`shield:` is a space-separated list of folder names under `boards/shields/` (searched in `zmk/app/`, config repo if it's a module, then `west.yml` modules):

- Order matters: `shield: urchin_left nice_view_adapter nice_view_gem` (keyboard → display pin adapter → display module). Out-of-order stacks fail or leave a dead display.
- Splits: `<kb>_left` / `<kb>_right` share `<kb>.dtsi` (matrix transform + physical layout).
- Dongle: `totem_dongle dongle_screen`.
- Don't guess shield names — read the module's `boards/shields/` (cached under `~/.cache/keyboard-doctor/zmk/<hash>/` after one `zmk_build.py` run).
- Metadata: `<shield>.zmk.yml` (`id`, `requires`, `siblings`, used by tools); `Kconfig.shield` (`SHIELD_<NAME>`); `Kconfig.defconfig` (`ZMK_KEYBOARD_NAME`, `ZMK_SPLIT_ROLE_CENTRAL`).

## Special targets

- `shield: settings_reset` on the same board wipes bonds, split pairing, and Studio keymap (BT off). Keep one in every `build.yaml`.
- `snippet: zmk-usb-logging` on a debug target enables USB CDC ACM logging (`debug.md`).
