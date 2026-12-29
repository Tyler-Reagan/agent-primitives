# ZMK version state (as of 2026-12)

This file owns ZMK version facts for this skill. Other files link here instead of restating them.

| | ZMK main | v0.3 |
|---|---|---|
| What it is | Development branch; v0.4 is cut from it (release PR #3024 still open, as of 2026-12) | Latest release, tag `v0.3.0` (2025-08-01) and branch `v0.3` |
| Zephyr | `v4.1.0+zmk-fixes` (fork main is 0 commits ahead of it; Zephyr 4.4 move is PR #3387, open) | 3.5 |
| LVGL | 9.3 | 8 |
| Board IDs | HWMv2: `<board>[@rev]/<soc>/zmk`, `zmk` variant required | flat (table below) |
| CI image | `zmkfirmware/zmk-build-arm:stable` (same digest as `:4.1`) | the v0.3 workflow also says `:stable` |

New repos from the template (created after 2025-07-03) are pinned to the release (`revision: v0.3`), so a fresh repo is v0.3 until the user moves it.

Main head as of 2026-12-29: `603bc3c75759ae59ead26d7e772f91157833a2e8` (2026-12-06). Upgrade scan 9917e2f1 (2026-05-22, ~87 commits behind head) → head for zmk-dongle-screen: 0 breaking changes. Display/event headers, LVGL (`zmkfirmware/lvgl` `f1db87ee`, v9.3.0-dev) and the Zephyr fork are all unchanged in that window, so st7789v driver drift risk is nil.

## Detect before editing

Run `scripts/zmk_check.py <repo>`; it reads all three signals. By hand:

| Signal | Where | ZMK main | v0.3 |
|---|---|---|---|
| zmk revision | `config/west.yml`, project `zmk` | `main` or a SHA | `v0.3` / `v0.3.0` |
| Board IDs | `build.yaml` `board:` | contain `/` or `@` | flat |
| Workflow ref | `.github/workflows/*.yml` `uses: zmkfirmware/zmk/...build-user-config.yml@<ref>` | `@main` or the same SHA | `@v0.3` |

A SHA does not tell you the era by itself; the board IDs and the workflow ref do. Keep the workflow ref equal to the west.yml SHA: the reusable workflow changes with ZMK (the main one runs `west boards --format {qualifiers}` and checks `CONFIG_ZMK_BOARD_COMPAT`).

## Mismatch → symptom

| Mismatch | Symptom |
|---|---|
| `@main` workflow, v0.3 source | `KeyError: 'qualifiers'` |
| Qualified board on v0.3 | `Invalid BOARD; see above` |
| Flat board on main | `No board named 'seeeduino_xiao_ble' found.` then `Invalid BOARD; see above.` (checked by a local build, 2026-12) |
| main board without the `zmk` variant (`xiao_ble`) | The build succeeds locally, then the CI step fails: "Missing ZMK Compat ... there is a ZMK variant available". `zmk_build.py` warns on it |
| Display module on LVGL 8 with ZMK main (or the reverse) | `lv_canvas_draw_rect` / `LV_IMG_CF_*` undeclared; see `lvgl-migrate.md` |

## v0.3 → main board IDs (zmk.dev/blog/2025/12/09/zephyr-4-1)

| v0.3 | main | short form |
|---|---|---|
| `nice_nano_v2` | `nice_nano@2.0.0//zmk` | `nice_nano//zmk` or `nice_nano/nrf52840/zmk` |
| `nice_nano` (v1) | `nice_nano@1.0.0//zmk` | `nice_nano@1//zmk` |
| `seeeduino_xiao_ble` | `xiao_ble//zmk` | `xiao_ble/nrf52840/zmk` also builds |
| `seeeduino_xiao_rp2040` | `xiao_rp2040//zmk` | |
| `nrfmicro_13` / `nrfmicro_13_52833` | `nrfmicro/nrf52840/zmk` / `nrfmicro/nrf52833/zmk` | qualifier required |
| `nrfmicro_11_flipped` | `nrfmicro@1.1.0/nrf52840/flipped_zmk` | |
| `bt60_v1` / `bt60_v2` | `bt60@1.0.0//zmk` / `bt60@2.0.0//zmk` | |
| `planck_rev6`, `bdn9_rev2`, `ferris_rev02` | `planck//zmk`, `bdn9//zmk`, `ferris//zmk` | |
| `corneish_zen_v2_left` | `corneish_zen_left//zmk` | v1: `corneish_zen_left@1//zmk` |

`//` means "default SoC": allowed only when the board has one SoC. Boards with several SoCs (nrfmicro) need the qualifier; there is no default.

## Moving a repo from v0.3 to main

1. `west.yml`: zmk `revision:` → a main SHA with a dated comment; same SHA in the workflow `uses:` ref.
2. `build.yaml`: every board → the main ID above (`settings_reset` targets too).
3. Out-of-tree **boards** (not shields) → HWMv2: `boards/<vendor>/<board>/board.yml`, `Kconfig.board` → `Kconfig.<board>` with `select SOC_...`, drop SoC/board lines from `_defconfig`. Shields need no change.
4. Remove `CONFIG_NFCT_PINS_AS_GPIOS` (devicetree `&uicr { nfct-pins-as-gpios; };` instead), `CONFIG_WS2812_STRIP`, and DC/DC Kconfig (now `&reg0`/`&reg1` in devicetree).
5. Board-specific shield overlays are named after the full target: `boards/nice_nano_nrf52840_zmk.overlay`, or with revision `nice_nano_nrf52840_zmk_2_0_0.overlay`.
6. Display modules: pin to an LVGL 9 commit or migrate (`lvgl-migrate.md`).
7. `scripts/zmk_build.py <repo>` before pushing.

Known open issue on main: central does not wake from sleep when Studio is enabled (zmk#3195, open as of 2026-12).
