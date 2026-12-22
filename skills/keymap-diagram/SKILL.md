---
name: keymap-diagram
description: Draws or updates box-drawing ASCII layer diagrams as comments inside ZMK .keymap and QMK keymap.c files, aligned over each binding. Use when adding, regenerating, or fixing keymap comment diagrams.
license: MIT
---

# Keymap diagrams

Diagrams are comments: they never change firmware. Edit only comment lines; leave every binding byte-for-byte unchanged.

## Pick the style from the file

| File | Style | Reference |
|---|---|---|
| ZMK `.keymap` | Heavy box (`┏━┓┃┣╋┫┗┻┛`) `//` lines above `bindings = <`, optional `// ╷` ruler inside | `references/zmk.md` |
| QMK `keymap.c` | `//╷` overlay ruler inside `LAYOUT(` and/or light box (`┌─┐│├┼┤└┴┘`) `/* */` block above `[LAYER] = LAYOUT(` | `references/qmk.md` |

Match the style already in the file when one exists.

## Procedure

1. Count the bindings in each layer first (or run `zmk_check.py` / `qmk_check.py` if available). A mismatch with the physical layout means the keymap is broken — report it, don't draw over it.
2. Measure the file: the column where bindings start and the widest binding token across *all* layers. That width (+1 space minimum) is the cell width for every layer.
3. Translate bindings to labels, render rows, then verify each cell's left border sits directly over the start of its binding. Adjust lead spaces after `//`, never the bindings.
4. Put combos on their own `//` line under the thumb row, not inside cells.

## Labels

- ZMK `&kp A` / QMK `KC_A` → `A`; `&kp SEMI`/`KC_SCLN` → `;`; `&kp LS(MINUS)`/`KC_UNDS` → `_`
- Mod-tap: `&mt LCTRL D`/`LCTL_T(KC_D)` → `CTRL/D` (QMK) or `CTRL+D` (ZMK); layer-tap `&lt NUM RET` → `NUM+RET` (keep the file's existing separator)
- `&trans`, `&none`, `_______`, `XXXXXXX` → blank cell (spaces only)
- `&bootloader`/`QK_BOOT` → `BOOT`; `&sys_reset`/`QK_RBT` → `RESET`; `&bt BT_SEL 0` → `BT 0`; `&kp C_VOL_UP`/`KC_VOLU` → `VOL+`
- Wrapped shortcuts get a short name, not the expression: `&kp LG(LS(N4))`/`S(G(KC_4))` → `SCRNSHT`

## Gotchas

- **One cell width for the whole file.** Deriving it per layer breaks alignment in other layers.
- **A 36-binding 6-column keymap is not 38-key.** Zenith/Totemist-style boards have blank row-2 pinky cells; count before picking a template.
- **Lines must not wrap.** Add `// clang-format off` / `// clang-format on` when the repo runs a formatter.
- **Existing diagrams drift.** Regenerate the whole layer's diagram after binding edits rather than patching one cell.

## Anti-Patterns

- DO NOT change bindings, binding indentation, or layer order while drawing.
- DO NOT write `TRANS`, `____`, or `---` for transparent/none keys.
