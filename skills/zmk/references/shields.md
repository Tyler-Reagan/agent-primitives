# ZMK shields

The `shield:` value in `build.yaml`: the folder name under some `boards/shields/` that ZMK can see. Search order (docs at the pinned SHA): `zmk/app/boards/shields/<shield>`, `<config repo>/boards/shields/<shield>` (when the repo is a module), `<module>/boards/shields/<shield>`.

## Stacking

`shield: urchin_left nice_view_adapter nice_view_gem`: keyboard, then the adapter that routes the display pins for this MCU footprint, then the display module. Each is a separate shield with its own `Kconfig.shield`/overlay; a later shield can reference nodes defined by an earlier one, so out-of-order stacks fail or build with a dead display.

## Finding a name

- Keyboard shields: the keyboard's module repo, `boards/shields/`. Splits are `<kb>_left`/`<kb>_right`, and a shared `<kb>.dtsi` holds the matrix transform and physical layout (what `zmk_check.py` counts keys against).
- Display modules name their shield after themselves (`nice_view_gem`); ZMK's own is `nice_view` with `nice_view_adapter`.
- Dongle builds stack the dongle role shield and its display: `totem_dongle dongle_screen`.
- When the user names a keyboard but not a shield, read the module's `boards/shields/` rather than guessing. `zmk_build.py` fetches every module into the cached workspace, so after one run the shields are on disk under `~/.cache/keyboard-doctor/zmk/<hash>/`.

## Shield metadata

`<shield>.zmk.yml` declares `id`, `requires` (e.g. `[pro_micro]`) and `siblings` (`[corne_left, corne_right]`); ZMK tools read it, the build does not. `Kconfig.shield` defines `SHIELD_<NAME>` from `$(shields_list_contains,<name>)`; `Kconfig.defconfig` sets `ZMK_KEYBOARD_NAME` and `ZMK_SPLIT_ROLE_CENTRAL` for the central half.
