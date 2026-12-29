# ZMK displays

ZMK main ships LVGL 9.3; v0.3 ships LVGL 8 (`version-state.md`). Widget code does not cross-compile; porting is `lvgl-migrate.md`.

## Module revisions by era

| Module | LVGL 8 (v0.3) | LVGL 9 (main) |
|---|---|---|
| nice-view-gem (M165437) | `3f38221c61ec` (2024-10-25) | `522bbf4903e3` (2026-01-25) or later |
| nice-view-elemental (kevinpastor) | `main` | branch `update-to-zmk-0.4` (PR #3 open as of 2026-12); pin SHA |
| ZMK built-in `nice_view` | built in | built in |

Judge era by API calls, not comments: `lv_canvas_draw_rect` / `LV_IMG_CF_*` = LVGL 8; `lv_layer_t` + `lv_canvas_init_layer` / `LV_COLOR_FORMAT_*` = LVGL 9.

## Panel types

| Panel | Bus / Res / Depth | Notes & key Kconfig |
|---|---|---|
| Sharp Memory LCD (nice!view, LS013B7DH05) | SPI, 168×144, 1-bit | Very low power, retains image, fast enough for animation. `CONFIG_ZMK_DISPLAY_BLANK_ON_IDLE=n`. Often needs `nice_view_adapter` shield before display shield |
| SSD1306 OLED | I2C/SPI, 128×32 or 128×64, 1-bit | Continuous draw; native driver. Keep `CONFIG_ZMK_DISPLAY_BLANK_ON_IDLE=y` (default for SSD1306) + `CONFIG_ZMK_SLEEP=y` |
| IL0323 ePaper | SPI, 1-bit | Near-zero static power; slow refresh (seconds, ghosting). Dedicated work queue essential + `CONFIG_ZMK_DISPLAY_TICK_PERIOD_MS=1000` |
| ST7789V / dongle screen | SPI, e.g. 240×135–320×240, 16-bit RGB565 | USB dongle only (high draw); LVGL 9 buffer uses `LV_COLOR_FORMAT_RGB565`. Raise dedicated thread stack to 4096 |

## Common Kconfig

```conf
CONFIG_ZMK_DISPLAY=y
CONFIG_ZMK_DISPLAY_STATUS_SCREEN_CUSTOM=y          # module screen; BUILT_IN is ZMK's
CONFIG_ZMK_DISPLAY_WORK_QUEUE_DEDICATED=y          # keeps display off system work queue
CONFIG_ZMK_DISPLAY_DEDICATED_THREAD_STACK_SIZE=4096 # default 3072; raise for large/color screens
```

Defaults at pinned main SHA: `ZMK_DISPLAY_TICK_PERIOD_MS` 10, dedicated thread priority 5. `ZMK_DISPLAY_INVERT` requires LVGL's mono theme (custom screens without it ignore it). Raise `LV_Z_MEM_POOL_SIZE` (8192+ on LVGL 9) if objects fail to allocate and the screen stays blank.

## Split vs dongle placement

- **Two-piece split**: each half with a panel includes the display shields in `build.yaml`; a peripheral only knows its own battery and connection state.
- **Dongle**: only the dongle has display shields and `CONFIG_ZMK_DISPLAY`; peripheral halves must NOT enable `CONFIG_ZMK_DISPLAY`. Enable `CONFIG_ZMK_SPLIT_BLE_CENTRAL_BATTERY_LEVEL_FETCHING=y` on the dongle. Multi-peripheral battery widgets typically map slot 0/1 by first-pair order: `settings_reset` the dongle and pair left then right to fix swapped indicators.

## Custom status screen module

```
my-screen/
  zephyr/module.yml              # build: cmake: . / kconfig: Kconfig / settings: board_root: .
  CMakeLists.txt  Kconfig
  boards/shields/my_screen/{Kconfig.shield,Kconfig.defconfig,my_screen.overlay}
  src/status_screen.c            # lv_obj_t *zmk_display_status_screen(void)
```

Subscribe to ZMK events (`ZMK_LISTENER` + `ZMK_SUBSCRIPTION` on `zmk_battery_state_changed`, `zmk_layer_state_changed`, `zmk_ble_active_profile_changed`, `zmk_wpm_state_changed`) and update LVGL from the display work queue.

## Widget gotchas (verified at ZMK 9917e2f1, LVGL f1db87ee)

- Zephyr `k_timer` expiry fns run in the system clock ISR (zephyr `doc/kernel/services/timing/timers.rst:37`): never call LVGL from one, hand off to `zmk_display_work_q()`. Real bug (100 ms modifier poll) fixed in zmk-dongle-screen `ec4ab3b`.
- `zmk_modifiers_state_changed` exists but is **never raised** anywhere in ZMK (`app/src/events/modifiers_state_changed.c` is only `ZMK_EVENT_IMPL`; `behavior_hold_tap.c:833` admits it). Subscribe to `zmk_keycode_state_changed` and re-read `zmk_hid_get_keyboard_report()` inside the work callback: listener order vs `hid_listener` is not guaranteed.
- `ZMK_DISPLAY_WIDGET_LISTENER` (`app/include/zmk/display.h:33`, 4-arg) appears in zero docs pages; the canonical idiom is `app/src/display/widgets/*.c`: `<name>_init()` convention, submit to `zmk_display_work_q()` only when `zmk_display_is_initialized()`.
- LVGL v9 naming: `LV_USE_IMAGE` not `LV_USE_IMG`; no `LV_USE_ANIMATION` Kconfig (animation is unconditional); no `LV_IMG_CF_*` in ZMK's LVGL fork, use `.magic = LV_IMAGE_HEADER_MAGIC` + `.cf = LV_COLOR_FORMAT_*`. v8 aliases (`lv_img_dsc_t`/`lv_img_create`/`lv_img_set_src`) still compile via `src/lv_api_map_v8.h` but will vanish, so they fail silently until then (zmk-dongle-screen `background.c` carried the v8 form as a latent build break behind a `=n` flag); prefer `lv_image_*`.
