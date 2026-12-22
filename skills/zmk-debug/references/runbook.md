# ZMK debug runbook

Symptom → check → fix. Era facts: the zmk skill's `references/version-state.md`. Scripts, from this skill's folder: `../zmk/scripts/zmk_check.py`, `../zmk/scripts/zmk_build.py`.

## Getting the real error

- CI: `gh run list --limit 5`, then `gh run view <id> --log-failed`. The useful lines are in the "West Build (<target>)" step; the "Kconfig file" and "Devicetree file" steps print the final `.config` and `zephyr.dts` even when the build fails.
- Locally: `zmk_build.py <repo> --target <name>` prints the first matching error with context and keeps the full log under the workspace's `out/<repo>/logs/`.
- `-- Found devicetree overlay:` and `-- ZMK Config Kconfig:` lines in the log list every file the build used. A file that is missing there is misnamed (era-specific names, shared vs per-half files).

## Build and CI errors

| Text | Cause | Fix |
|---|---|---|
| `No board named '<x>' found.` / `Invalid BOARD; see above.` | Flat ID on main, or qualified ID on v0.3 | Convert with the table in version-state.md |
| `KeyError: 'qualifiers'` | Workflow `@main` against v0.3 source | Workflow ref = west.yml revision |
| CI "Missing ZMK Compat ... ZMK variant available" | Board without `//zmk` variant on main | Add the variant |
| `devicetree error: ...keymap:109 (column 4): parse error: expected ';' or ','` | Syntax at that line (column is post-preprocessor). An unknown keycode or a missing header (`BT_SEL` without `bt.h`) also lands here | Fix the line; add the header |
| `devicetree error: ... lacks #binding-cells` | Wrong parameter count against a node without cells (v0.3-era docs example: `&kp BT_SEL 0`) | Fix the binding |
| `'DT_N_S_keymap_S_<layer>_P_bindings_IDX_<n>_PH_FULL_NAME' undeclared` (v0.3: `..._PH_P_label`) | A malformed binding at or just before position n of that layer: a bare `SPACE` without `&kp`, or an extra parameter (`&kp BT_SEL 0` gives this on main, reproduced 2026-12) | Count from 0 in that layer; `zmk_check.py` flags a short layer first |
| `devicetree error: /keymap/<layer>: undefined node label 'xyz'` | Behavior label not defined: typo, a custom behavior outside the `/ { behaviors { } }` it should live in, or a behavior your ZMK pin or module does not have | Fix the name or define it; check the behavior exists at your pin |
| `Keymap node not found, check a keymap is available` | No `compatible = "zmk,keymap"`, or the keymap file name doesn't match the shield | Rename to `<kb>.keymap` |
| `warning: <SYM> ... was assigned the value 'y' but got the value 'n'` | A dependency is off (e.g. `ZMK_STUDIO_TRANSPORT_BLE` needs `ZMK_BLE`); Zephyr aborts on Kconfig warnings | Read the unsatisfied-dependencies list printed with it |
| `CONFIG_NFCT_PINS_AS_GPIOS`, `CONFIG_WS2812_STRIP` undefined symbol | Removed on main | `&uicr { nfct-pins-as-gpios; };` / delete |
| `region 'FLASH' overflowed by N bytes` / `region 'RAM' overflowed` | Too much built in: Studio keeps every behavior, logging, big display buffers | Omit behaviors (`#define ZMK_BEHAVIORS_OMIT_<X>` before `behaviors.dtsi`), drop `zmk-usb-logging`, smaller LVGL pool |
| `lv_canvas_draw_*` / `LV_IMG_CF_*` undeclared | LVGL 8 module on main | Pin a LVGL-9 SHA or port (the zmk skill's `references/lvgl-migrate.md`) |
| `west update` fails on a project | Revision gone (force-pushed branch, deleted tag) or remote undeclared | Pin an existing SHA; declare the remote |
| HWMv2: `Kconfig.board` ignored, `board.yml` missing, `No board named` for an out-of-tree board | Board not converted | version-state.md "Moving a repo" step 3 |

Actions matrix: an empty or unparsable `build.yaml` makes the matrix job emit "Empty build matrix file" and build nothing. `fail-fast: false`, so read each failed target's log, not only the first.

## Flashing

| Symptom | Fix |
|---|---|
| No drive after double-tap reset | Double-tap faster; on nice!nano/XIAO a single tap just resets. A board flashed with a broken image still has the UF2 bootloader |
| `&bootloader` does nothing on main | Main enters the bootloader through boot retention. ZMK's `//zmk` variants of nice!nano and XIAO nRF52840 set it up already; a stock board (no `zmk` variant) or an out-of-tree board needs it added (zmk.dev/docs/development/hardware-integration/bootloader). Double-tap reset still works |
| Works, but wrong half behaves oddly | Left image on the right half (no error is shown). Check artifact names before copying |

## Split pairing

1. Same firmware build on all parts (one CI run).
2. Still not pairing: flash `settings_reset` to **every** part (order does not matter), then the real images, then reset central and peripherals at about the same time (reset buttons or power switches). The reset image has Bluetooth off, so nothing pairs until the real images are on.
3. Then forget the keyboard on every host and pair again (host bonds were cleared too).
4. Dongle: `CONFIG_ZMK_SPLIT_BLE_CENTRAL_PERIPHERALS` must equal the number of halves, `BT_MAX_CONN`/`BT_MAX_PAIRED` = peripherals + host profiles. Halves built as central (left half default) never connect to the dongle: add `-DCONFIG_ZMK_SPLIT_ROLE_CENTRAL=n` unless the shield defaults it.

## Host pairing

| Symptom | Fix |
|---|---|
| Connected but no keystrokes, one profile | Forget on host, `&bt BT_CLR` on that profile, pair again (Windows: also toggle Bluetooth off/on) |
| Pairs on USB power but types nothing over BLE | Output is USB; `&out OUT_BLE` |
| Windows/old Intel Mac flaky | `CONFIG_ZMK_BLE_EXPERIMENTAL_CONN=y` (disables 2M PHY); managed Windows: `CONFIG_ZMK_BLE_PASSKEY_ENTRY=y` |
| Weak link | `CONFIG_BT_CTLR_TX_PWR_PLUS_8=y` on every part |
| Dual-boot host | One profile per OS; bonds are per host address |

## USB logging

Add a debug target with `snippet: zmk-usb-logging` (costs battery; don't ship it). Read with `tio /dev/tty.usbmodem*` (macOS) or `tio /dev/ttyACM0` (Linux), or `screen <dev> 115200`. `CONFIG_LOG_PROCESS_THREAD_STARTUP_DELAY_MS=8000` catches boot messages. To debug BLE while plugged in, switch output to BLE first (`&out OUT_BLE`), since USB is preferred by default.

## Studio

| Symptom | Fix |
|---|---|
| Not listed at zmk.studio (Chrome/Edge) | The web app uses USB serial except on Linux; connect the central by a data cable. Native apps also do BLE |
| Listed USB device, no serial port | Central built without `studio-rpc-usb-uart` |
| "Locked" | Press the `&studio_unlock` key |
| `.keymap` edits ignored after flashing | Studio's saved keymap wins; "Restore Stock Settings" in Studio |
| No layout shown | Shield lacks `zmk,physical-layout` in `chosen` |
| Linux permission error | User needs the serial group (`dialout`/`uucp`) |
| Central stops waking from sleep with Studio on (main) | zmk#3195, open as of 2026-12 |
