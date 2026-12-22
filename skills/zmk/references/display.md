# ZMK displays

ZMK main ships LVGL 9.3; v0.3 ships LVGL 8 (`version-state.md`). Widget code written for one does not compile on the other; porting is `lvgl-migrate.md`. Per-panel notes: `display-hardware.md`.

## Pick the module revision to match ZMK

| Module | LVGL 8 (v0.3) | LVGL 9 (main) |
|---|---|---|
| nice-view-gem (M165437) | `3f38221c61ec` (2024-10-25, last before the port) | `522bbf4903e3` "Update for zephyr v4.1" (2026-01-25) or later |
| nice-view-elemental (kevinpastor) | `main` | branch `update-to-zmk-0.4`, PR #3 still open (as of 2026-12); pin its SHA |
| ZMK's `nice_view` | built in | built in |

Decide the era from the module's API calls, not its comments: `lv_canvas_draw_rect(canvas, ...)` and `LV_IMG_CF_*` are LVGL 8; `lv_layer_t` + `lv_canvas_init_layer` and `LV_COLOR_FORMAT_*` are LVGL 9.

## Kconfig

```conf
CONFIG_ZMK_DISPLAY=y
CONFIG_ZMK_DISPLAY_STATUS_SCREEN_CUSTOM=y     # a module's screen; BUILT_IN is ZMK's
CONFIG_ZMK_DISPLAY_WORK_QUEUE_DEDICATED=y     # UI updates off the system work queue
CONFIG_ZMK_DISPLAY_DEDICATED_THREAD_STACK_SIZE=4096   # default 3072; raise for big custom screens
```

Defaults at the pinned main SHA: `ZMK_DISPLAY_BLANK_ON_IDLE` y only with SSD1306, `ZMK_DISPLAY_TICK_PERIOD_MS` 10, dedicated thread priority 5. `ZMK_DISPLAY_INVERT` only exists when LVGL's mono theme is on; a custom screen that does not use that theme ignores it. Modules usually set `LV_Z_MEM_POOL_SIZE` themselves; raise it (8192+ on LVGL 9) when objects fail to allocate and the screen stays blank.

## Where the display lives

- Two-piece split: each half that has a panel gets the display shields in its `build.yaml` entry; the peripheral's screen shows only what a peripheral knows (its own battery, connection).
- Dongle: only the dongle has a display; the halves have no display shields. Battery widgets for several peripherals need `CONFIG_ZMK_SPLIT_BLE_CENTRAL_BATTERY_LEVEL_FETCHING=y` on the dongle, and they map peripherals in the order they first paired; `settings_reset` the dongle and pair left then right to fix swapped indicators.

## Custom status screen module

```
my-screen/
  zephyr/module.yml              # build: cmake: . / kconfig: Kconfig / settings: board_root: .
  CMakeLists.txt  Kconfig
  boards/shields/my_screen/{Kconfig.shield,Kconfig.defconfig,my_screen.overlay}
  src/status_screen.c            # lv_obj_t *zmk_display_status_screen(void)
```

Widgets subscribe to ZMK events (`ZMK_LISTENER` + `ZMK_SUBSCRIPTION` on `zmk_battery_state_changed`, `zmk_layer_state_changed`, `zmk_ble_active_profile_changed`, `zmk_wpm_state_changed`) and update LVGL objects from the display work queue. Read an LVGL-9 module that already builds on your pin (nice-view-gem ≥ `522bbf49`, or the dongle-screen repo) before writing a new one.
