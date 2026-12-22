# ZMK debug runbook

Symptom → check → fix. Era facts: `version-state.md`. Scripts: `scripts/zmk_check.py`, `scripts/zmk_build.py`.

## Getting the real error

- CI: `gh run list --limit 5`, then `gh run view <id> --log-failed`. Real errors are in "West Build (<target>)"; "Kconfig file" and "Devicetree file" print `.config` and `zephyr.dts` even on failure.
- Locally: `python3 scripts/zmk_build.py <repo> --target <name>` prints the first real error with context and keeps full logs under `out/<repo>/logs/`.
- `-- Found devicetree overlay:` and `-- ZMK Config Kconfig:` list every file actually used; missing files are misnamed (era-specific board names or shared-vs-per-half override).

## Build and CI errors

| Text | Cause | Fix |
|---|---|---|
| `No board named '<x>' found.` / `Invalid BOARD; see above.` | Flat ID on main, or qualified ID on v0.3 | Convert via `version-state.md` |
| `KeyError: 'qualifiers'` | Workflow `@main` against v0.3 source | Match workflow ref to `west.yml` revision |
| CI "Missing ZMK Compat ... ZMK variant available" | Board missing `//zmk` on main | Add `//zmk` variant |
| `devicetree error: ...keymap:N (column C): parse error` | Syntax, unknown keycode, or missing header (`BT_SEL` without `bt.h`) | Fix line / add header |
| `devicetree error: ... lacks #binding-cells` | Wrong parameter count against 0-cell node | Fix binding |
| `'DT_N_S_keymap_S_<layer>_P_bindings_IDX_<n>_PH_FULL_NAME' undeclared` (v0.3: `..._PH_P_label`) | Malformed binding at/before 0-based index `n` (bare `SPACE`, or `&kp BT_SEL 0`) | Fix position `n`; `zmk_check.py` flags short layers |
| `devicetree error: /keymap/<layer>: undefined node label 'xyz'` | Typo, custom behavior outside `/ { behaviors { } }`, or missing at pin | Fix name/placement/pin |
| `Keymap node not found, check a keymap is available` | Missing `compatible = "zmk,keymap"` or filename ≠ shield | Rename to `<kb>.keymap` |
| `warning: <SYM> ... assigned 'y' but got 'n'` | Unsatisfied Kconfig dependency (Zephyr aborts on warnings) | Enable listed dependency |
| `CONFIG_NFCT_PINS_AS_GPIOS` / `CONFIG_WS2812_STRIP` undefined | Removed on main | `&uicr { nfct-pins-as-gpios; };` / delete |
| `region 'FLASH'/'RAM' overflowed` | Studio keeps all behaviors, logging, or big display buffers | `#define ZMK_BEHAVIORS_OMIT_<X>` before `behaviors.dtsi`, drop `zmk-usb-logging`, shrink LVGL pool |
| `lv_canvas_draw_*` / `LV_IMG_CF_*` undeclared | LVGL 8 module on main | Pin LVGL 9 SHA or port (`lvgl-migrate.md`) |
| `west update` fails | Deleted branch/tag or undeclared remote | Pin existing SHA; declare remote |
| HWMv2: `Kconfig.board` ignored, `board.yml` missing | Out-of-tree board not converted | `version-state.md` step 3 |

Empty/unparsable `build.yaml` emits "Empty build matrix file" and builds nothing. Matrix uses `fail-fast: false`; check every failed target.

## Flashing

| Symptom | Fix |
|---|---|
| No drive after double-tap reset | Double-tap faster (single tap just resets). A broken image doesn't harm the UF2 bootloader |
| `&bootloader` does nothing on main | Main uses boot retention; ZMK `//zmk` variants set it up, stock/out-of-tree boards need it added. Double-tap reset still works |
| Wrong half behaves oddly | Left image flashed onto right half (no error shown); check artifact names |

## Split pairing

1. Same build on all parts (one CI run).
2. Still failing: flash `settings_reset` to **every** part, then real images, then reset central and peripherals together.
3. Forget the keyboard on every host and re-pair.
4. Dongle: `CONFIG_ZMK_SPLIT_BLE_CENTRAL_PERIPHERALS` = halves; `BT_MAX_CONN`/`BT_MAX_PAIRED` = peripherals + host profiles; halves need `-DCONFIG_ZMK_SPLIT_ROLE_CENTRAL=n` unless shield defaults it.

## Host pairing

| Symptom | Fix |
|---|---|
| Connected, no keystrokes (one profile) | Forget on host, `&bt BT_CLR` on profile, re-pair (Windows: toggle BT off/on) |
| Pairs on USB power, no BLE output | Switch to BLE: `&out OUT_BLE` |
| Windows / old Intel Mac flaky | `CONFIG_ZMK_BLE_EXPERIMENTAL_CONN=y` (disables 2M PHY); managed Windows: `CONFIG_ZMK_BLE_PASSKEY_ENTRY=y` |
| Weak link | `CONFIG_BT_CTLR_TX_PWR_PLUS_8=y` on every part |
| Dual-boot host | One profile per OS |

## USB logging

Add a debug target with `snippet: zmk-usb-logging` (costs battery; don't ship). Read via `tio /dev/tty.usbmodem*` (macOS), `tio /dev/ttyACM0` (Linux), or `screen <dev> 115200`. Add `CONFIG_LOG_PROCESS_THREAD_STARTUP_DELAY_MS=8000` for boot logs. Use `&out OUT_BLE` to log BLE while on USB power.

## Studio

| Symptom | Fix |
|---|---|
| Not listed at `zmk.studio` (Chrome/Edge) | Browser uses USB serial except on Linux; use data cable or native app (BLE) |
| USB device listed, no serial port | Central missing `studio-rpc-usb-uart` snippet |
| "Locked" | Press `&studio_unlock` |
| `.keymap` edits ignored after flash | Studio's saved keymap wins; "Restore Stock Settings" in Studio |
| No layout shown | Shield lacks `zmk,physical-layout` in `chosen` |
| Linux permission error | Add user to `dialout`/`uucp` |
| Central won't wake from sleep with Studio (main) | zmk#3195 (open as of 2026-12) |
