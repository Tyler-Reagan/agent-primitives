---
name: zmk
description: ZMK firmware config work on ZMK main (Zephyr 4.1) or v0.3, with scripts that check a config repo and build it locally in Docker. Covers west.yml, build.yaml, board and shield IDs, Kconfig, keymap behaviors, new config repos, displays and LVGL 8 to 9 porting. Use when the user edits a .keymap, west.yml or build.yaml, asks "which board ID do I use", "how do I pin ZMK", "move my config to ZMK main", "set up a new zmk-config", "add a nice!view", "add a dongle", "port this display module to LVGL 9", asks about hold-tap, home-row mods, combos, macros or Studio, or says "build my ZMK firmware locally". For build errors, failed CI, pairing or flashing problems, use zmk-debug.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan)
  version: "2.0.0"
  domain: keyboard-firmware
  triggers: zmk, west.yml, build.yaml, .keymap, board id, shield, hold-tap, home row mods, combos, zmk studio, nice!view, dongle, lvgl 9, zephyr 4.1, new zmk config, build zmk locally
  role: specialist
  scope: implementation
  output-format: code
  related-skills: zmk-debug, keymap-diagram
---

# ZMK

## Domain Language

- **central**: the part that talks to the host (USB/BLE HID); runs the keymap, combos and Studio. Left half by default; the dongle in a dongle build.
- **peripheral**: a part that only sends key positions to the central over BLE split.
- **board**: the controller target in `build.yaml` (`nice_nano//zmk`). **shield**: a hardware add-on folder under `boards/shields/` (keyboard, adapter, display). **module**: a repo pulled by `west.yml` that registers via `zephyr/module.yml`.
- **ZMK main**: development branch, Zephyr 4.1, LVGL 9, HWMv2 board IDs; v0.4 will be cut from it. **v0.3**: latest release, Zephyr 3.5, LVGL 8, flat board IDs.

## Start here

1. Run `python3 scripts/zmk_check.py <repo>` (era, board IDs, pins, remotes, workflow ref, Studio placement, removed Kconfig, per-layer binding count). Treat its ERROR lines first.
2. Read the reference for the task; read `references/version-state.md` whenever the era matters (board IDs, display modules, CI).
3. After edits, `python3 scripts/zmk_build.py <repo>` builds every `build.yaml` target in Docker the way CI does. `--list`, `--target N|name`, `-v` to stream. First run downloads Zephyr into `~/.cache/keyboard-doctor/zmk/<hash>/` (minutes); later runs take ~20 s per target. The repo is mounted read-only.

| Task | Read |
|---|---|
| Era, board ID conversion, v0.3 → main move | `references/version-state.md` |
| west.yml, build.yaml, CI workflow, Kconfig, splits/dongles | `references/config.md` |
| Board IDs, board-specific shield overlays | `references/boards.md` |
| Shield names and stacking | `references/shields.md` |
| Behaviors, hold-tap, combos, macros, Studio vs .keymap | `references/keymap.md`, `references/keycodes.md` |
| New repo | `references/new-config.md`, templates in `assets/` |
| Displays, module revisions | `references/display.md`, `references/display-hardware.md` |
| LVGL 8 → 9 port | `references/lvgl-migrate.md` |

Ask the user in one form when you need several answers (board, shield, era, topology, display, Studio).

## Gotchas

- **The pinned SHA decides the era, not the word "main".** All three of a repo's signals must agree: west.yml zmk revision, board IDs, and the `build-user-config.yml@<ref>` in the workflow. Keep the workflow ref equal to the west.yml SHA.
- **A board without the `zmk` variant builds locally and then fails CI** ("Missing ZMK Compat"). `xiao_ble` is wrong on main; `xiao_ble//zmk` and `xiao_ble/nrf52840/zmk` are right.
- **nice!nano v1 is also nRF52840**: on main it is a revision, `nice_nano@1.0.0//zmk`, not a different SoC.
- **A shared `<kb>.conf` makes ZMK ignore `<kb>_left.conf` and `<kb>_right.conf`.** Same for `.keymap`.
- **Studio changes outlive reflashing.** After Studio saves anything, `.keymap` edits do nothing until "Restore Stock Settings" in Studio (or a `settings_reset` flash, which also drops bonds).
- **Undeclared remotes and missing `revision:` fail late.** A project's `remote:` must be under `remotes:`; a project without `revision:` resolves to `defaults: revision:` or west's `master`.
- **Exact snippet names**: USB logging is `zmk-usb-logging` (`usb-logging` does not exist); Studio over USB is `studio-rpc-usb-uart`.
- **`MAX_COMBOS_PER_KEY` / `MAX_KEYS_PER_COMBO` are deprecated on main** (computed from devicetree); don't add them to fix combos.
- **Display modules follow LVGL, not ZMK**: nice-view-gem before `522bbf49` (2026-01-25) is LVGL 8 and fails on main; after it, fails on v0.3.

## Anti-Patterns

- DO NOT pin anything to a branch name (`main`) in a config the user flashes daily; pin SHAs with dated comments.
- DO NOT put the Studio snippet or `CONFIG_ZMK_STUDIO` on a peripheral.
- DO NOT copy module source into the config repo; add it to `west.yml`.
- DO NOT give version claims without "as of <date>" or the SHA you checked.
- DO NOT write into the user's repo from the build script or a Docker mount; build output belongs in the cache.

Troubleshooting (build errors, CI, flashing, pairing, Studio connection) belongs to **zmk-debug**; ASCII layer diagrams to **keymap-diagram**.
