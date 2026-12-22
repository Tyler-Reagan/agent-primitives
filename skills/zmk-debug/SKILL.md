---
name: zmk-debug
description: Symptom-to-fix runbook for ZMK firmware failures, backed by a local Docker build that shows the first real error. Use when a ZMK build or GitHub Actions run fails ("Invalid BOARD", "No board named", "KeyError qualifiers", "Missing ZMK Compat", "devicetree error", "undefined node label", "region FLASH overflowed", "lv_canvas_draw_rect undeclared"), when the user pastes a CI log or asks "why did my zmk build fail", or reports "halves won't pair", "keyboard connects but doesn't type", "dongle not connecting", "flashed but nothing works", "&bootloader does nothing", "ZMK Studio won't connect", or wants USB logging. For writing config or keymaps, use zmk.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan)
  version: "2.0.0"
  domain: keyboard-firmware
  triggers: zmk build error, github actions failed, invalid board, keyerror qualifiers, missing zmk compat, devicetree error, flash overflowed, split not pairing, dongle not connecting, bluetooth not typing, zmk studio not connecting, settings_reset, usb logging
  role: diagnostic
  scope: troubleshooting
  output-format: text
  related-skills: zmk, keymap-diagram
---

# ZMK debug

## Domain Language

- **central** / **peripheral**: the part that talks to the host vs the parts that only report key positions to it. A dongle is the central of a dongle build.
- **target**: one `build.yaml` entry (board + shields + snippet + cmake-args) = one firmware image.
- **settings_reset**: a ZMK shield whose image wipes stored settings (bonds, split pairing, Studio keymap) and runs with Bluetooth off.
- **ZMK main** / **v0.3**: the two eras; their facts live in the **zmk** skill's `references/version-state.md`.

## Method

1. Get the first real error, not the last line. CI: `gh run view <id> --log-failed`. Locally: `python3 ../zmk/scripts/zmk_build.py <repo> --target <name>` prints it with context and leaves the full log in the cache.
2. Run `python3 ../zmk/scripts/zmk_check.py <repo>`: an era mismatch, an unpinned module or a short layer explains many failures before any log reading.
3. Match the symptom in `references/runbook.md` (build/CI, flashing, split pairing, host pairing, USB logging, Studio) and apply the fix.
4. Rebuild locally to confirm before the user pushes or flashes.

Script paths are relative to this skill's folder (the `zmk` skill is its sibling).

## Gotchas

- **Errors at the end of a CI log are cascades.** `ninja: build stopped` and `FATAL ERROR: command exited with status 1` only say *that* it failed; the cause is the first `devicetree error`, `error:` or `No board named` above them.
- **On main, a bad binding shows up as `..._bindings_IDX_<n>_PH_FULL_NAME undeclared`**, not as a devicetree error. Both a bare `SPACE` (missing `&kp`) and `&kp BT_SEL 0` produce it (reproduced 2026-12). `n` is the 0-based binding in that layer.
- **A board without `//zmk` builds locally but fails the CI compat step.** A green local build is not proof for that one case; `zmk_build.py` prints a warning for it.
- **`settings_reset` goes on every part, then the real images, then reset them together.** The reset image has Bluetooth off; until real firmware is back nothing shows up in any Bluetooth list. Afterwards every host must forget and re-pair.
- **Plugged in by USB, the keyboard types over USB.** To test or log BLE while on USB power, select `&out OUT_BLE` first.
- **zmk.studio in the browser only connects over USB except on Linux.** A BLE-only central never appears there; the native apps do BLE.
- **Flashing the left image onto the right half gives no error**, just a keyboard that misbehaves. Check the artifact name against the half.
- **A dongle build whose halves were built as central never pairs.** Halves need `ZMK_SPLIT_ROLE_CENTRAL=n` unless their shield defaults it; the dongle's `ZMK_SPLIT_BLE_CENTRAL_PERIPHERALS` must equal the number of halves.

## Anti-Patterns

- DO NOT diagnose from the last 10 lines of a log.
- DO NOT reach for `settings_reset` on a single-host problem; clear that host's profile (`&bt BT_CLR`) and re-pair first.
- DO NOT ship firmware with `zmk-usb-logging` or `CONFIG_ZMK_SETTINGS_RESET_ON_START=y`.
- DO NOT tell the user a fix works until a local build of the affected target passes.
