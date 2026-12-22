# ZMK keymap ASCII diagrams

Diagrams are comments: edit only comment lines; leave every binding byte-for-byte unchanged.

## Rules

1. Run `python3 scripts/zmk_check.py <repo>` first — if a layer's binding count is wrong, report it instead of drawing over it.
2. Measure the binding start column and widest binding token across *all* layers; use one cell width for the whole file (default 15 in Tyler's keymaps; +1 space min). Keep the 3-space gap between halves constant on every row, including thumbs.
3. Verify each cell's left `┃` aligns directly over its binding start; adjust lead spaces after `//`, never the bindings. Regenerate the whole layer diagram when bindings change.
4. Put combos on their own `//` line under the thumb row.
5. Labels: `&kp A` → `A`, `&kp SEMI` → `;`, `&kp LS(MINUS)` → `_`; mod/layer-tap `&mt LCTRL D` → `CTRL+D`, `&lt NUM RET` → `NUM+RET` (keep file's separator); `&trans`/`&none` → blank spaces (never `TRANS`/`____`); `&bootloader` → `BOOT`, `&sys_reset` → `RESET`, `&bt BT_SEL 0` → `BT 0`, `&kp C_VOL_UP` → `VOL+`; wrapped shortcuts get a short name (`&kp LG(LS(N4))` → `SCRNSHT`).

## 34-key, 5×3 + 2 thumbs (Urchin, Sweep, Cradio, Hypergolic)

Lead spacing `//  ` (bindings start at col 14). Thumbs attach under columns 3–4 of each half.

```c
//  ┏━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┓   ┏━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┓
//  ┃ Q             ┃ W             ┃ E             ┃ R             ┃ T             ┃   ┃ Y             ┃ U             ┃ I             ┃ O             ┃ P             ┃
//  ┣━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━┫   ┣━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━┫
//  ┃ A             ┃ S             ┃ D             ┃ F             ┃ G             ┃   ┃ H             ┃ J             ┃ K             ┃ L             ┃ ;             ┃
//  ┣━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━┫   ┣━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━┫
//  ┃ Z             ┃ X             ┃ C             ┃ V             ┃ B             ┃   ┃ N             ┃ M             ┃ ,             ┃ .             ┃ /             ┃
//  ┗━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━┫   ┣━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━┛
//                                                  ┃ SYS+TAB       ┃ DEV+SPACE     ┃   ┃ BSPC          ┃ NUM+RET       ┃
//                                                  ┗━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━┛   ┗━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━┛
```

## 38-key, 6×3 + 3 thumbs with row-2 pinky (TOTEM)

Lead spacing `// ` (bindings start at col 13). Outer pinky column stays closed on rows 0–1 (blank cells); thumbs attach under columns 3–5. For 36-key near-matches (Zenith, Totemist), leave the row-2 outer pinky cells blank too.

```c
// ┏━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┓   ┏━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━┓
// ┃               ┃ Q             ┃ W             ┃ E             ┃ R             ┃ T             ┃   ┃ Y             ┃ U             ┃ I             ┃ O             ┃ P             ┃               ┃
// ┣━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━┫   ┣━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━┫
// ┃               ┃ A             ┃ S             ┃ D             ┃ F             ┃ G             ┃   ┃ H             ┃ J             ┃ K             ┃ L             ┃ ;             ┃               ┃
// ┣━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━┫   ┣━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━┫
// ┃ HYPER         ┃ Z             ┃ X             ┃ C             ┃ V             ┃ B             ┃   ┃ N             ┃ M             ┃ ,             ┃ .             ┃ /             ┃ '             ┃
// ┗━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━┫   ┣━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━╋━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━┛
//                                                 ┃ ESC           ┃ SYS+TAB       ┃ DEV+SPACE     ┃   ┃ BSPC          ┃ NUM+RET       ┃ FUN+DEL       ┃
//                                                 ┗━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━┛   ┗━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━┛
```

## Optional column ruler inside `bindings = <`

Use `╷` aligned over each binding column when the binding block is visually ambiguous:

```c
        // ╷               ╷               ╷               ╷               ╷               ╷               ╷   ╷               ╷               ╷               ╷               ╷               ╷               ╷
```
