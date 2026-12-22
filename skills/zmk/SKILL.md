---
name: zmk
description: ZMK firmware config, keymaps, ASCII layer diagrams, displays, LVGL 8→9 porting, local Docker builds, and troubleshooting on ZMK main (Zephyr 4.1) or v0.3. Use for west.yml, build.yaml, board/shield IDs, .keymap behaviors/diagrams, Kconfig, CI/build errors, flashing, split/dongle pairing, USB logging, or ZMK Studio.
license: MIT
---

# ZMK

## Domain Language

- **central** / **peripheral**: the part that talks to the host (USB/BLE HID; runs keymap, combos, Studio; left half or dongle) vs parts that only send key positions over BLE split.
- **board**: controller target in `build.yaml` (`nice_nano//zmk`). **shield**: folder under `boards/shields/` (keyboard, adapter, display). **module**: repo in `west.yml` with `zephyr/module.yml`.
- **settings_reset**: shield that wipes stored bonds, split pairing, and Studio keymap (Bluetooth off).
- **ZMK main**: Zephyr 4.1, LVGL 9, HWMv2 board IDs (v0.4 will be cut from it). **v0.3**: Zephyr 3.5, LVGL 8, flat board IDs.

## Start here

1. Run `python3 scripts/zmk_check.py <repo>` (era, board IDs, pins, remotes, workflow ref, Studio placement, removed Kconfig, per-layer binding count). Treat ERROR lines first.
2. For build/CI failures, get the **first real error**, not the tail: CI `gh run view <id> --log-failed`, or locally `python3 scripts/zmk_build.py <repo> --target <name>`.
3. Read the reference for the task (`references/version-state.md` whenever era matters).
4. After edits, confirm with `python3 scripts/zmk_build.py <repo>` (`--list`, `--target N|name`, `-v`). First run caches Zephyr in `~/.cache/keyboard-doctor/zmk/<hash>/` (minutes); later runs take ~20 s/target. Repo is mounted read-only.

| Task | Read |
|---|---|
| Era, board ID conversion, v0.3 → main move | `references/version-state.md` |
| west.yml, build.yaml, CI workflow, Kconfig, splits/dongles | `references/config.md` |
| Board IDs, shield names/stacking, per-board overlays | `references/boards-shields.md` |
| Behaviors, hold-tap, combos, macros, keycodes, Studio | `references/keymap.md` |
| Box-drawing ASCII layer diagrams in `.keymap` | `references/diagram.md` |
| Displays, panels, module revisions | `references/display.md` |
| LVGL 8 → 9 display module port | `references/lvgl-migrate.md` |
| Build/CI errors, flashing, pairing, USB logging, Studio issues | `references/debug.md` |

Ask the user in one form when several answers are needed (board, shield, era, topology, display, Studio).

## Gotchas

- **The pinned SHA decides the era, not the word "main".** `west.yml` zmk revision, `build.yaml` board IDs, and workflow `build-user-config.yml@<ref>` must all agree.
- **A board without `//zmk` builds locally then fails CI** ("Missing ZMK Compat"). Use `xiao_ble//zmk`, not `xiao_ble`. `zmk_build.py` warns on this.
- **nice!nano v1 is also nRF52840**: on main it is `nice_nano@1.0.0//zmk` (a revision, not a different SoC).
- **A shared `<kb>.conf` makes ZMK ignore `<kb>_left.conf`/`<kb>_right.conf`.** Same for `.keymap`.
- **Studio changes outlive reflashing.** `.keymap` edits do nothing until "Restore Stock Settings" in Studio (or `settings_reset`, which also drops bonds). `zmk.studio` in the browser uses USB only except on Linux; native apps do BLE.
- **On main, a malformed binding surfaces as `..._bindings_IDX_<n>_PH_FULL_NAME undeclared`** (0-based index `n` in that layer), not a devicetree error.
- **Exact snippet names**: USB logging is `zmk-usb-logging`; Studio over USB is `studio-rpc-usb-uart`.
- **Plugged in by USB, the keyboard types over USB.** Switch with `&out OUT_BLE` to test/log BLE on USB power.
- **`settings_reset` goes on every part, then real images, then reset together.** Forget and re-pair on every host afterwards.
- **Dongle halves built as central never pair.** Set `ZMK_SPLIT_ROLE_CENTRAL=n` on halves unless their shield defaults it; dongle `ZMK_SPLIT_BLE_CENTRAL_PERIPHERALS` = number of halves.
- **Display modules follow LVGL, not ZMK**: `nice-view-gem` before `522bbf49` (2026-01-25) is LVGL 8 (v0.3); after is LVGL 9 (main).
- **Undeclared remotes and missing `revision:` fail late.** `MAX_COMBOS_PER_KEY` / `MAX_KEYS_PER_COMBO` are deprecated on main.

## Anti-Patterns

- DO NOT pin a daily-driver config to a floating branch (`main`); pin SHAs with dated comments.
- DO NOT put Studio snippet or `CONFIG_ZMK_STUDIO` on a peripheral.
- DO NOT copy module source into the config repo; add it to `west.yml`.
- DO NOT diagnose from the last 10 lines of a CI log, or claim a fix works without a passing local build.
- DO NOT reach for `settings_reset` on a single-host issue (`&bt BT_CLR` + re-pair first), and DO NOT ship `zmk-usb-logging` or `CONFIG_ZMK_SETTINGS_RESET_ON_START=y`.
- DO NOT give version claims without "as of <date>" or the checked SHA, or write into the user's repo from Docker.
