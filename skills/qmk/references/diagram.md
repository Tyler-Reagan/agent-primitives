# QMK keymap ASCII diagrams

Diagrams are comments: edit only comment lines; leave every binding byte-for-byte unchanged. Add `// clang-format off` / `// clang-format on` if the repo runs a formatter.

## Rules

1. Run `python3 scripts/qmk_check.py <kb dir>` first — if a layer's `LAYOUT` arg count is wrong, report it instead of drawing over it.
2. Match the style already in the file (often both decorative block + overlay ruler). Regenerate the whole layer diagram when bindings change.
3. Labels: `KC_A` → `A`, `KC_SCLN` → `;`, `KC_UNDS` → `_`; mod/layer-tap `LCTL_T(KC_D)` → `CTRL/D`, `LT(_NUM, KC_ENT)` → `NUM/ENT` (keep file's separator); `_______`/`XXXXXXX` → blank spaces (never `TRANS`/`____`); `QK_BOOT` → `BOOT`, `QK_RBT` → `RESET`, `KC_VOLU` → `VOL+`; wrapped shortcuts get a short name (`S(G(KC_4))` → `SCRNSHT`).

## Decorative block (`/* ... */` above `[LAYER] = LAYOUT(`)

Light box (`┌─┬┐│├┼┤└┴┘`) shaped like the board, no alignment with bindings. Labels ≤ 8 chars, centred. `╨`/`╤` mark the TRRS notch; `╌┄┈┈───═╡` is the cable trace on row 0 only (left half).

```c
/*
   ┌─────────────────────────────────────────────────┐
   │ b a s e                                         │      ╭╮╭╮╭╮╭╮
   └─────────────────────────────────────────────────┘      │╰╯╰╯╰╯│
             ┌─────────┬─────────┬─────────┬─────────┬──────╨──┐┌──╨──────┬─────────┬─────────┬─────────┬─────────┐
     ╌┄┈┈───═╡    Q    │    W    │    E    │    R    │    T    ││    Y    │    U    │    I    │    O    │    P    │
             ├─────────┼─────────┼─────────┼─────────┼─────────┤├─────────┼─────────┼─────────┼─────────┼─────────┤
             │    A    │  GUI/S  │ CTRL/D  │ SHFT/F  │    G    ││    H    │ SHFT/J  │ CTRL/K  │  GUI/L  │    ;    │
   ┌─────────┼─────────┼─────────┼─────────┼─────────┼─────────┤├─────────┼─────────┼─────────┼─────────┼─────────┼─────────┐
   │  HYPER  │    Z    │    X    │    C    │    V    │    B    ││    N    │    M    │    ,    │    .    │    /    │    '    │
   └─────────┴─────────┴─────────┼─────────┼─────────┼─────────┤├─────────┼─────────┼─────────┼─────────┴─────────┴─────────┘
                                 │   ESC   │ SYS/TAB │ DEV/SPC ││  BSPC   │ NUM/ENT │ FUN/DEL │
                                 └─────────┴─────────┴─────────┘└─────────┴─────────┴─────────┘ */
```

## Overlay ruler (`//╷` inside `LAYOUT(`, above row 0)

Each `╷` marks a binding column (10-char columns below); `╷╷` marks the center gap. Lead spacing matches where binding values start; labels ≤ 9 chars.

```c
   [_BASE] = LAYOUT(
//╷         ╷         ╷         ╷         ╷         ╷         ╷╷         ╷         ╷         ╷         ╷         ╷         ╷
              KC_Q,     KC_W,     KC_E,     KC_R,     KC_T,      KC_Y,     KC_U,     KC_I,     KC_O,     KC_P,
```
