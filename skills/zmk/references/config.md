# ZMK config repo: west.yml, build.yaml, CI, Kconfig

Version facts live in `version-state.md`. For brand-new repos on v0.3, start from `zmk init` / `zmkfirmware/unified-zmk-config-template`; for main or dongle builds, use the snippets below.

## west.yml

```yaml
manifest:
  remotes:
    - name: zmkfirmware
      url-base: https://github.com/zmkfirmware
    - name: m165437                    # every remote a project names must be declared here
      url-base: https://github.com/M165437
  projects:
    - name: zmk
      remote: zmkfirmware
      revision: 9917e2f1371d5bb051bf8eb782c1297db41d742b  # main @ 2026-05-22
      import: app/west.yml             # pulls Zephyr, LVGL, HALs; without it nothing builds
    - name: nice-view-gem
      remote: m165437
      revision: 0a50fe209d929c916c5664c6affd0f4977c6b012  # main @ 2026-02-27, LVGL 9
  self:
    path: config
```

- Give every project its own `revision:`. A project without one takes `defaults: revision:`, and with no defaults west uses `master`, which many repos no longer have.
- No `defaults:` block in new repos: it only hides floating revisions.
- A SHA with a dated comment is the pin; a branch name floats. `revision: v0.3` is the ZMK-recommended release pin (a branch that only gets fixes).
- Modules register through their own `zephyr/module.yml`; list them as projects, never copy their source in.
- If the config repo itself has `zephyr/module.yml` (shields or boards in the repo), CI adds it with `-DZMK_EXTRA_MODULES=<repo>`; its `boards/shields/...` then resolve like any module's.

## build.yaml

Read by CI as a GitHub Actions matrix: top-level `board:`/`shield:` lists are crossed, `include:` entries are added as-is.

| Field | Notes |
|---|---|
| `board` | Era-specific ID, see `boards-shields.md` |
| `shield` | Space-separated stack: keyboard → adapter → display module |
| `snippet` | `studio-rpc-usb-uart` (Studio over USB), `zmk-usb-logging` (logs), one per target |
| `cmake-args` | `-DCONFIG_...=y`; applies to that target only |
| `artifact-name` | Default is `<shield>-<board with / → _>-zmk`, e.g. `corne_left-nice_nano__zmk-zmk` |

A Kconfig symbol set in both `cmake-args` and a `.conf` takes the `cmake-args` value. Pick one place per symbol. The effective value is in the CI step "`<target>` Kconfig file" or `build/zephyr/.config`.

## .github/workflows/build.yml

```yaml
on: [push, pull_request, workflow_dispatch]
jobs:
  build:
    uses: zmkfirmware/zmk/.github/workflows/build-user-config.yml@9917e2f1371d5bb051bf8eb782c1297db41d742b  # = west.yml zmk pin
```

Inputs (as of 2026-12): `build_matrix_path` (default `build.yaml`), `config_path` (`config`), `fallback_binary` (`bin`), `archive_name` (`firmware`). Each target uploads `artifact-<name>`; a final job merges them into one `firmware` artifact (`gh run download <id>`).

## Kconfig (.conf)

`config/corne.conf` (and `corne.keymap`) apply to both `corne_left` and `corne_right`. **If the shared file exists, `corne_left.conf`/`corne_right.conf` are ignored**, so per-half settings need per-half files only. **`config/<shield>.conf` also overrides the shield's own `boards/shields/<s>/<s>.conf`**: `app/boards/post_boards_shields.cmake` ~L68-73 appends `ZMK_CONFIG/<shield>.conf` after the shield-dir conf, and kconfig merges BOARD_DEFCONFIG -> CONF_FILE -> shield_conf_files -> EXTRA_CONF_FILE (`zephyr/cmake/modules/kconfig.cmake:300-308`); proven live (a shield-dir `CONFIG_...=y` was silently overridden; check the final `.config`). Symbols below were checked against the docs at the pinned main SHA:

```conf
CONFIG_ZMK_KEYBOARD_NAME="Urchin"        # docs: max 16 chars; a change needs a settings reset to show
CONFIG_ZMK_SLEEP=y
CONFIG_ZMK_IDLE_SLEEP_TIMEOUT=1800000    # ms
CONFIG_BT_CTLR_TX_PWR_PLUS_8=y           # stronger link to host and between halves
CONFIG_ZMK_BLE_EXPERIMENTAL_CONN=y       # disables 2M PHY; Windows Realtek/Intel and old Intel Macs
CONFIG_ZMK_BLE_PASSKEY_ENTRY=y           # some managed Windows hosts; re-pair every host after
CONFIG_BT_GATT_ENFORCE_SUBSCRIPTION=n    # Windows battery notification bug
CONFIG_ZMK_HID_REPORT_TYPE_NKRO=y        # may break some BIOS/UEFI
CONFIG_ZMK_POINTING=y                    # mouse keys; include <dt-bindings/zmk/pointing.h>
CONFIG_ZMK_STUDIO_TRANSPORT_BLE=y        # set explicitly on the central when Studio should work over BLE
# Retained-mem bootloader (Adafruit nRF52, e.g. XIAO BLE):
# CONFIG_RETAINED_MEM=y / CONFIG_RETENTION=y / CONFIG_RETENTION_BOOT_MODE=y
# CONFIG_ZMK_BOOTMODE_MAGIC_VALUE_BOOTLOADER_TYPE_ADAFRUIT_NRF52=y
```

`CONFIG_ZMK_SETTINGS_RESET_ON_START=y` wipes bonds on every boot: debugging only.

## Splits and dongles

- Central: left half by default (`CONFIG_ZMK_SPLIT_ROLE_CENTRAL` from the shield's `Kconfig.defconfig`). Studio snippet and `CONFIG_ZMK_STUDIO` go on the central only.
- Dongle: the dongle shield sets `ZMK_SPLIT_ROLE_CENTRAL=y`, `ZMK_SPLIT_BLE_CENTRAL_PERIPHERALS=<halves>`, and `BT_MAX_CONN`/`BT_MAX_PAIRED` = peripherals + profiles. Former central halves get `cmake-args: -DCONFIG_ZMK_SPLIT=y -DCONFIG_ZMK_SPLIT_ROLE_CENTRAL=n` unless their shield already defaults to peripheral. Flash `settings_reset` to every part before the first dongle flash.
- `&bootloader`, `&sys_reset` and other source-local behaviors act on the half whose key was pressed; from a combo they always run on the central.

## Module repo vs config repo

A **module** has `zephyr/module.yml` at its root and provides `boards/shields/<name>/` or `boards/<vendor>/<board>/` plus optional `src/`, `Kconfig`, `CMakeLists.txt`. A **config repo** has `config/west.yml` and `build.yaml`; it may also be a module (all three of the user's ZMK repos are). Shield names are the `boards/shields/` folder names; see `boards-shields.md`.
