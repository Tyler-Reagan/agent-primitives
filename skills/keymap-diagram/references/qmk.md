# QMK diagram styles

Two styles, often both in one file:

- **Decorative block** (`/* ... */` above `[LAYER] = LAYOUT(`): light box (`┌─┬┐│├┼┤└┴┘`) shaped like the board, no alignment with bindings. Labels ≤ 8 chars, centred. `╨`/`╤` mark the TRRS notch; `╌┄┈┈───═╡` is the cable trace on row 0 only (left half).
- **Overlay ruler** (`//╷` inside `LAYOUT(`, above row 0): each `╷` marks a binding column; `╷╷` marks the center gap. Lead spacing matches where binding values start. Labels ≤ 9 chars.

## Decorative block: TOTEM (38-key)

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

## Overlay ruler (10-char columns)

```c
   [_BASE] = LAYOUT(
//╷         ╷         ╷         ╷         ╷         ╷         ╷╷         ╷         ╷         ╷         ╷         ╷         ╷
              KC_Q,     KC_W,     KC_E,     KC_R,     KC_T,      KC_Y,     KC_U,     KC_I,     KC_O,     KC_P,
```
