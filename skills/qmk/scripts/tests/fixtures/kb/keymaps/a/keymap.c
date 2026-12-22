#include QMK_KEYBOARD_H
// isLeftHand in a comment is ignored
const uint16_t PROGMEM keymaps[][MATRIX_ROWS][MATRIX_COLS] = {
    [0] = LAYOUT(KC_A, MT(MOD_LSFT, KC_LPRN), KC_MPLY, S(KC_1)),
    [1] = LAYOUT_alias(KC_A, KC_B, KC_C),
};
bool is_left(void) { return isLeftHand; }
