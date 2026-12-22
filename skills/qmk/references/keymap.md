# QMK keymap reference

Templates: `../assets/`. Checked against qmk_firmware docs and vial-qmk source, 2026-12.

## keymap.c shape

```c
#include QMK_KEYBOARD_H

enum layers { _BASE, _SYM, _NAV };
enum custom_keycodes { ARROW = SAFE_RANGE };      // custom keycodes start at SAFE_RANGE

#define HM_S LGUI_T(KC_S)                         // aliases keep LAYOUT() rows aligned
#define SYM_SPC LT(_SYM, KC_SPC)

const uint16_t PROGMEM keymaps[][MATRIX_ROWS][MATRIX_COLS] = {
    [_BASE] = LAYOUT(/* exactly as many args as the layout in keyboard.json */),
};
```

`keymap.json` is the data-driven alternative (`"layout": "LAYOUT"`, `"layers": [[...], ...]`); `qmk json2c` / `qmk c2json` convert, and VIA's export converts with `qmk via2json`. `scripts/qmk_check.py` counts each layer against the layout.

## Hold-tap keys

| Keycode | Hold | Tap |
|---|---|---|
| `MT(MOD_LSFT, KC_A)` = `LSFT_T(KC_A)` | modifier | basic keycode |
| `LT(_NAV, KC_SPC)` | momentary layer (layers 0–15 only) | basic keycode |
| `OSM(MOD_LSFT)`, `OSL(_SYM)` | normal | one-shot |
| `TT(_NAV)` | momentary | toggles after `TAPPING_TOGGLE` taps |

`MT`/`LT` keep only the low 8 bits of the tap keycode (`(kc) & 0xFF`), so `MT(MOD_LSFT, KC_LPRN)` compiles and types `9`. For shifted or quantum taps, intercept in `process_record_user` (check `record->tap.count && record->event.pressed`, send, return false).

## Tap-hold tuning (config.h)

```c
#define TAPPING_TERM 200          // default 200; TAPPING_TERM_PER_KEY + get_tapping_term() per key
#define PERMISSIVE_HOLD           // hold if another key is pressed and released inside the term
#define HOLD_ON_OTHER_KEY_PRESS   // hold as soon as another key goes down (aggressive)
#define QUICK_TAP_TERM 120        // tap-then-hold within this repeats the tap
#define RETRO_TAPPING             // lone hold past the term still sends the tap
#define CHORDAL_HOLD              // same-hand chords resolve as tap (home-row mods)
#define FLOW_TAP_TERM 150         // a hold-tap pressed soon after another key is a tap
#define SPECULATIVE_HOLD          // apply the mod at once while undecided (QMK 2025-11; not in Vial as of 2026-12)
```

Vial builds turn `CHORDAL_HOLD` on and expose these in the QMK Settings tab; values saved there live in EEPROM and override the defines until the EEPROM is reset.

## Tap dance (TAP_DANCE_ENABLE)

```c
enum { TD_ESC_CAPS };
tap_dance_action_t tap_dance_actions[] = {
    [TD_ESC_CAPS] = ACTION_TAP_DANCE_DOUBLE(KC_ESC, KC_CAPS),
};
// in a layer: TD(TD_ESC_CAPS)
```

Custom functions: since the 2025-11-30 cycle the state is not in the action; call `tap_dance_get_state(QK_TAP_DANCE_GET_INDEX(keycode))`, which returns a pointer (`->count`). Vial-qmk still has the old struct (`changes.md`).

## Combos (COMBO_ENABLE)

```c
const uint16_t PROGMEM jk_combo[] = {KC_J, KC_K, COMBO_END};
combo_t key_combos[] = { COMBO(jk_combo, KC_ESC) };
```

QMK sizes `key_combos` itself; delete any old `COMBO_COUNT`. `COMBO_TERM` (50), `COMBO_TERM_PER_COMBO`, `combo_should_trigger()` for layer filters. A combo over mod-tap, layer-tap or tap-dance keys lists the full keycode from the keymap (`LGUI_T(KC_S)`, not `KC_S`); `COMBO_MUST_TAP_PER_COMBO` keeps such combos from eating holds.

## Other & keycode gotchas

- Authoritative keycode list: `docs/keycodes.md` in the tree you build (Vial may lack newer ones; `changes.md`).
- Short punctuation aliases: `KC_MINS`, `KC_EQL`, `KC_LBRC`, `KC_RBRC`, `KC_BSLS`, `KC_SCLN`, `KC_QUOT`, `KC_GRV`, `KC_COMM`, `KC_SLSH`; nav/edit: `KC_ENT`, `KC_BSPC`, `KC_SPC`, `KC_PGUP`, `KC_PGDN`, `KC_PSCR`, `KC_SCRL`, `KC_APP`; media: `KC_MUTE`, `KC_VOLU`, `KC_VOLD`, `KC_MPLY`, `KC_MNXT`, `KC_MPRV`, `KC_BRIU`, `KC_BRID`.
- Shifted aliases (`KC_EXLM`, `KC_LPRN`, `KC_UNDS`, `KC_LCBR`, `KC_COLN`, `KC_DQUO`, `KC_QUES`, `KC_TILD`, etc.) work in `LAYOUT()` but silently drop shift inside `MT()`/`LT()`.
- Special/quantum: `XXXXXXX` (`KC_NO`), `_______` (`KC_TRNS`), `QK_BOOT` (bootloader), `QK_RBT` (reboot), `EE_CLR` (formats EEPROM: Vial edits, QMK Settings, possibly `EE_HANDS`), `DB_TOGG` (debug output), `CW_TOGG` (Caps Word).
- Media/consumer keys need EXTRAKEY (`features.extrakey` or `EXTRAKEY_ENABLE = yes`); without it they send nothing.
- `SEND_STRING("text")`, `SS_LCTL("c")`, `SS_TAP(X_ENTER)`, `SS_DELAY(100)`; `tap_code16(LSFT(KC_9))` sends shifted codes.
- Userspace: shared code in `users/<name>/` with `<name>.c` + `rules.mk`, or an External Userspace repo (`config.md`).
