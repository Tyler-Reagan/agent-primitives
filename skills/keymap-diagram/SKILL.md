---
name: keymap-diagram
description: Draws box-drawing ASCII diagrams of keyboard layers as comments inside ZMK .keymap and QMK keymap.c files, aligned so each cell sits over its binding. Use when the user asks to "add a keymap diagram", "draw the layout", "make the keymap readable", "add ascii art above the layers", "update the diagram after I changed the keymap", or wants a visual of a ZMK or QMK layer in the file itself. Also for fixing a diagram that no longer matches the bindings.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan)
  version: "2.0.0"
  domain: keyboard-firmware
  triggers: keymap diagram, ascii keymap, draw the layout, pretty keymap, box drawing, layer diagram, keymap comment art
  role: specialist
  scope: formatting
  output-format: code
  related-skills: zmk, qmk
---

# Keymap diagrams

Diagrams are comments: they never change firmware. Edit only comment lines; leave every binding byte-for-byte as it was.

## Pick the style from the file

| File | Style | Reference |
|---|---|---|
| ZMK `.keymap` | Heavy box (`┏━┓┃┣╋┫┗┻┛`) `//` lines above `bindings = <`, plus an optional `// ╷` column ruler inside it | `references/zmk.md` |
| QMK `keymap.c`, overlay | `//╷` ruler line inside `LAYOUT(`, directly above the first row | `references/qmk.md` |
| QMK `keymap.c`, decorative | Light box (`┌─┐│├┼┤└┴┘`) `/* */` block above `[LAYER] = LAYOUT(`; no alignment with bindings | `references/qmk.md` |

Rendered examples for the user's two shapes: `references/layout-34key-5col.md` (Urchin/Sweep 34-key) and `references/layout-38key-6col.md` (TOTEM 38-key). Match the style already in the file when there is one.

## Procedure

1. Count the bindings in each layer first. ZMK: `python3 ../zmk/scripts/zmk_check.py <repo>`; QMK: `python3 ../qmk/scripts/qmk_check.py <kb dir>` (paths from this skill's folder). A count that doesn't match the layout means the keymap is broken; report it, don't draw over it.
2. Measure the file: the column where binding values start and the width of the widest binding token across *all* layers. That width (+1 space minimum) is the cell width for every layer.
3. Translate bindings to labels (below), render rows, then check each cell's left border sits directly above the start of its binding. Adjust the lead spaces after `//`, never the bindings.
4. Combos go on their own `//` line under the thumb row, not inside cells.

## Labels

- ZMK `&kp A` / QMK `KC_A` → `A`; `&kp SEMI`/`KC_SCLN` → `;`; `&kp LS(MINUS)`/`KC_UNDS` → `_`
- Mod-tap: `&mt LCTRL D`/`LCTL_T(KC_D)` → `CTRL/D` (QMK style) or `CTRL+D`; layer-tap `&lt NUM RET` → `NUM+RET`; keep the file's existing separator
- `&trans`, `&none`, `_______`, `XXXXXXX` → blank cell (spaces only)
- `&bootloader`/`QK_BOOT` → `BOOT`; `&sys_reset`/`QK_RBT` → `RESET`; `&bt BT_SEL 0` → `BT 0`; `&kp C_VOL_UP`/`KC_VOLU` → `VOL+`
- Wrapped shortcuts get a name, not the expression: `&kp LG(LS(N4))`/`S(G(KC_4))` → `SCRNSHT`

## Gotchas

- **One cell width for the whole file.** Deriving it per layer breaks alignment in every other layer.
- **A 36-binding 6-column keymap is not the 38-key template.** Zenith/Totemist-style boards have no row-2 pinky keys; their pinky cells stay blank. Count before choosing a template.
- **Lines must not wrap.** Each diagram row is one physical line; a formatter or editor wrap destroys it. Disable clang-format on the block (`// clang-format off`) when the repo runs it.
- **Existing diagrams drift.** When bindings changed, regenerate the whole layer's diagram rather than patching one cell.

## Anti-Patterns

- DO NOT change bindings, indentation of binding lines, or layer order while drawing.
- DO NOT write `TRANS`, `____` or `---` for transparent/none keys.
