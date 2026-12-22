# New ZMK config repo

The official starting point is the `zmkfirmware/unified-zmk-config-template` repo (or `zmk init` from ZMK CLI); it pins new repos to the v0.3 release. Use the templates in `../assets/` when the user wants ZMK main or a dongle, or is building outside the template.

## Ask first, in one form

1. Board (controller): nice!nano v2, XIAO nRF52840, other → its ID from `boards-shields.md`.
2. Keyboard shield name, and which module provides it (a module needs a `west.yml` remote + project).
3. ZMK main (Studio + newest features, LVGL 9, moves under you between pins) or v0.3 (release; LVGL-8 display modules).
4. Topology: unibody, split (left = central), or dongle (dongle = central; which board?).
5. Display: none, nice!view (built-in screen), nice-view-gem or another module, dongle screen.
6. Studio: yes adds the snippet + `CONFIG_ZMK_STUDIO` on the central only, and a `&studio_unlock` key.

Board IDs and display-module revisions both depend on answer 3, so do not generate before it.

## Files to produce

| File | From |
|---|---|
| `config/west.yml` | `../assets/west.yml`; v0.3: `revision: v0.3`; main: a SHA with a dated comment |
| `build.yaml` | `../assets/build.yaml`; always include `settings_reset` |
| `.github/workflows/build.yml` | `../assets/build.yml`; ref = west.yml zmk revision |
| `config/<kb>.keymap` | the shield's default keymap from its module, then edit (`keymap.md`) |
| `config/<kb>.conf` or `<kb>_left.conf`/`<kb>_right.conf` | shared file overrides the per-half ones; pick one scheme (`config.md`) |

Then run `scripts/zmk_check.py <repo>` and `scripts/zmk_build.py <repo>` before the first push; a local build fetches every module, which also confirms the shield names exist.

## First flash

1. `settings_reset` to every part (both halves, and the dongle), then the real firmware to each.
2. Power the central first; peripherals pair to it automatically.
3. Pair the host to the central only. In a dongle setup the halves never pair with the host.
