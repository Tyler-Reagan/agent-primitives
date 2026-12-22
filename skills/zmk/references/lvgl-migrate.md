# LVGL 8 → 9 migration (display modules, v0.3 → ZMK main)

Ground truth: `M165437/nice-view-gem` commit `522bbf49` ("Update for zephyr v4.1", 2026-01-25). ZMK main ships LVGL 9.3.

## Order of work

1. Move the config repo to main first (`version-state.md`: pin, workflow ref, board IDs).
2. Kconfig: `select LV_USE_IMG` → `select LV_USE_IMAGE`; raise `LV_Z_MEM_POOL_SIZE` 4096 → 8192 for custom screens.
3. Canvas buffers: `lv_color_t cbuf[]` → `uint8_t cbuf[CANVAS_BUF_SIZE]`; `LV_IMG_CF_*` → `LV_COLOR_FORMAT_*`.
4. Add the four `canvas_draw_*` wrappers below to `util.c`/`util.h`, then rename every `lv_canvas_draw_*` call site (all widgets must move together) and `lv_draw_img_dsc_t` → `lv_draw_image_dsc_t` (`lv_draw_img_dsc_init` → `lv_draw_image_dsc_init`).
5. Background & rotation: `lv_canvas_fill_bg(canvas, LVGL_BACKGROUND, LV_OPA_COVER)`; rewrite `rotate_canvas` with `lv_draw_sw_rotate` (drop `cbuf` arg at all call sites).
6. Screen init: set `bg_color` + `bg_opa` right after `lv_obj_create`, or the screen renders black.
7. Image `.c` assets: `lv_img_dsc_t` → `lv_image_dsc_t`, drop `.header.always_zero` and `.header.reserved`, rename `.header.cf` (`LV_IMG_DECLARE` is unchanged).
8. Single pixel: `lv_canvas_set_px_color(c, x, y, col)` → `lv_canvas_set_px(c, x, y, col, LV_OPA_COVER)`.
9. Run `python3 scripts/zmk_build.py <repo>` and fix anything remaining.

| Compile error | Step |
|---|---|
| `lv_canvas_draw_rect` / `lv_draw_img_dsc_t` undeclared | 4 |
| `LV_IMG_CF_TRUE_COLOR` undeclared | 3 |
| `LV_USE_IMG` unknown symbol | 2 |
| `.always_zero` / `.reserved` no member | 7 |
| `lv_canvas_transform` undeclared | 5 |
| builds, black screen | 6 |

Trust call signatures, not comments in half-migrated modules (comments often have v8/v9 backwards).

## Canvas buffer (step 3)

```c
#define CANVAS_COLOR_FORMAT LV_COLOR_FORMAT_L8  // grayscale; LV_COLOR_FORMAT_I1 for 1-bit, RGB565 for color
#define CANVAS_BUF_SIZE LV_CANVAS_BUF_SIZE(CANVAS_SIZE, CANVAS_SIZE, \
    LV_COLOR_FORMAT_GET_BPP(CANVAS_COLOR_FORMAT), LV_DRAW_BUF_STRIDE_ALIGN)

uint8_t cbuf[CANVAS_BUF_SIZE];  // update struct fields to uint8_t too
lv_canvas_set_buffer(canvas, cbuf, W, H, CANVAS_COLOR_FORMAT);
```

## Draw wrappers (step 4, `util.c` + matching prototypes in `util.h`)

`lv_canvas_init_layer` / `lv_canvas_finish_layer` may be called multiple times per draw function.

```c
void canvas_draw_rect(lv_obj_t *canvas, int32_t x, int32_t y, int32_t w, int32_t h,
                      lv_draw_rect_dsc_t *rect_dsc) {
    lv_layer_t layer;
    lv_canvas_init_layer(canvas, &layer);
    lv_area_t coords = {x, y, x + w - 1, y + h - 1};
    lv_draw_rect(&layer, rect_dsc, &coords);
    lv_canvas_finish_layer(canvas, &layer);
}

void canvas_draw_text(lv_obj_t *canvas, int32_t x, int32_t y, int32_t max_w,
                      lv_draw_label_dsc_t *label_dsc, const char *text) {
    lv_layer_t layer;
    lv_canvas_init_layer(canvas, &layer);
    label_dsc->text = text;
    lv_area_t coords = {x, y, x + max_w, y + CANVAS_SIZE};
    lv_draw_label(&layer, label_dsc, &coords);
    lv_canvas_finish_layer(canvas, &layer);
}

void canvas_draw_line(lv_obj_t *canvas, const lv_point_t *points, uint32_t point_cnt,
                      lv_draw_line_dsc_t *line_dsc) {
    lv_layer_t layer;
    lv_canvas_init_layer(canvas, &layer);
    for (uint32_t i = 1; i < point_cnt; i++) {
        line_dsc->p1 = points[i - 1];
        line_dsc->p2 = points[i];
        lv_draw_line(&layer, line_dsc);
    }
    lv_canvas_finish_layer(canvas, &layer);
}

void canvas_draw_img(lv_obj_t *canvas, int32_t x, int32_t y, const void *src,
                     lv_draw_image_dsc_t *img_dsc) {
    lv_layer_t layer;
    lv_canvas_init_layer(canvas, &layer);
    const lv_image_dsc_t *img_src = (const lv_image_dsc_t *)src;
    img_dsc->src = img_src;
    lv_area_t coords = {x, y, x + img_src->header.w - 1, y + img_src->header.h - 1};
    lv_draw_image(&layer, img_dsc, &coords);
    lv_canvas_finish_layer(canvas, &layer);
}
```

## Rotation & screen init (steps 5–6)

```c
void rotate_canvas(lv_obj_t *canvas) {
    static uint8_t cbuf_tmp[CANVAS_BUF_SIZE];
    uint8_t *cbuf = lv_canvas_get_draw_buf(canvas)->data;
    memcpy(cbuf_tmp, cbuf, CANVAS_BUF_SIZE);
    lv_canvas_fill_bg(canvas, LVGL_BACKGROUND, LV_OPA_COVER);
    const int32_t stride = lv_draw_buf_width_to_stride(CANVAS_SIZE, CANVAS_COLOR_FORMAT);
    lv_draw_sw_rotate(cbuf_tmp, cbuf, CANVAS_SIZE, CANVAS_SIZE, stride, stride,
                      LV_DISPLAY_ROTATION_270, CANVAS_COLOR_FORMAT);
}

// Right after lv_obj_create in zmk_widget_screen_init:
lv_obj_set_style_bg_color(widget->obj, LVGL_BACKGROUND, LV_PART_MAIN);
lv_obj_set_style_bg_opa(widget->obj, LV_OPA_COVER, LV_PART_MAIN);
```

## Image format constants (step 7)

| v8 | v9 |
|---|---|
| `LV_IMG_CF_INDEXED_1BIT` | `LV_COLOR_FORMAT_I1` |
| `LV_IMG_CF_TRUE_COLOR` | `LV_COLOR_FORMAT_RGB565` or `LV_COLOR_FORMAT_L8` |
| `LV_IMG_CF_ALPHA_8BIT` | `LV_COLOR_FORMAT_A8` |

For animation-heavy modules, batch-replace `lv_img_dsc_t` → `lv_image_dsc_t`, delete `.header.always_zero` / `.header.reserved` lines, and map `.header.cf` across the image directory.
