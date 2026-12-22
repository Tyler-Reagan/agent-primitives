// keymap.c template: 38-key TOTEM layout (5x3 + pinky + 3 thumbs per side).
// Match the LAYOUT arg count to your keyboard.json; scripts/qmk_check.py counts it.
// Non-base layers use _______ (fall through to base) for keys they don't change.
#include QMK_KEYBOARD_H

enum my_layers { _BASE, _SYM, _NAV, _NUM, _FUN, _BOOT };

// ── Home-row mods (include only if Q5 = yes) ─────────────────────────────────
#define GUI_S  MT(MOD_LGUI, KC_S)
#define CTL_D  MT(MOD_LCTL, KC_D)
#define SHT_F  MT(MOD_LSFT, KC_F)
#define SHT_J  MT(MOD_RSFT, KC_J)
#define CTL_K  MT(MOD_RCTL, KC_K)
#define GUI_L  MT(MOD_RGUI, KC_L)

// ── Thumb layer-taps ──────────────────────────────────────────────────────────
#define SYM_SPC LT(_SYM, KC_SPC)
#define NAV_TAB LT(_NAV, KC_TAB)
#define NUM_ENT LT(_NUM, KC_ENT)
#define FUN_DEL LT(_FUN, KC_DEL)

const uint16_t PROGMEM keymaps[][MATRIX_ROWS][MATRIX_COLS] = {

   [_BASE] = LAYOUT(
//╷         ╷         ╷         ╷         ╷         ╷
              KC_Q,     KC_W,     KC_E,     KC_R,     KC_T,        KC_Y,     KC_U,     KC_I,     KC_O,     KC_P,
              KC_A,     GUI_S,    CTL_D,    SHT_F,    KC_G,        KC_H,     SHT_J,    CTL_K,    GUI_L,    KC_SCLN,
   XXXXXXX,   KC_Z,     KC_X,     KC_C,     KC_V,     KC_B,        KC_N,     KC_M,     KC_COMM,  KC_DOT,   KC_SLSH,  XXXXXXX,
                                  KC_ESC,   NAV_TAB,  SYM_SPC,     KC_BSPC,  NUM_ENT,  FUN_DEL
   ),

   [_SYM] = LAYOUT(
//╷         ╷         ╷         ╷         ╷         ╷
              _______,  _______,  _______,  _______,  _______,     KC_MINS,  KC_LCBR,  KC_RCBR,  KC_GRV,   KC_EQL,
              KC_LGUI,  KC_LALT,  KC_LCTL,  KC_LSFT,  _______,     KC_UNDS,  KC_LBRC,  KC_RBRC,  KC_QUOT,  KC_DLR,
   _______,   _______,  _______,  _______,  _______,  _______,     _______,  KC_AMPR,  KC_BSLS,  KC_ASTR,  _______,  _______,
                                  _______,  _______,  _______,     KC_AT,    KC_LPRN,  KC_RPRN
   ),

   [_NAV] = LAYOUT(
//╷         ╷         ╷         ╷         ╷         ╷
              _______,  _______,  _______,  _______,  _______,     _______,  KC_MPRV,  KC_VOLD,  KC_VOLU,  KC_MNXT,
              KC_LGUI,  KC_LALT,  KC_LCTL,  KC_LSFT,  _______,     _______,  KC_LEFT,  KC_DOWN,  KC_UP,    KC_RGHT,
   _______,   _______,  _______,  _______,  _______,  _______,     _______,  _______,  _______,  _______,  _______,  _______,
                                  _______,  _______,  _______,     KC_MPLY,  _______,  KC_MUTE
   ),

   [_NUM] = LAYOUT(
//╷         ╷         ╷         ╷         ╷         ╷
              KC_MINS,  KC_7,     KC_8,     KC_9,     _______,     _______,  _______,  _______,  _______,  _______,
              KC_EQL,   KC_4,     KC_5,     KC_6,     _______,     _______,  KC_RSFT,  KC_RCTL,  KC_RALT,  KC_RGUI,
   _______,   _______,  KC_1,     KC_2,     KC_3,     _______,     _______,  _______,  _______,  _______,  _______,  _______,
                                  KC_DOT,   KC_0,     _______,     _______,  _______,  _______
   ),

   [_FUN] = LAYOUT(
//╷         ╷         ╷         ╷         ╷         ╷
              KC_F12,   KC_F7,    KC_F8,    KC_F9,    _______,     _______,  _______,  _______,  _______,  _______,
              KC_F11,   KC_F4,    KC_F5,    KC_F6,    _______,     _______,  KC_RSFT,  KC_RCTL,  KC_RALT,  KC_RGUI,
   _______,   KC_F10,   KC_F1,    KC_F2,    KC_F3,    _______,     _______,  _______,  _______,  _______,  _______,  _______,
                                  _______,  KC_SPC,   KC_TAB,      _______,  _______,  _______
   ),

   [_BOOT] = LAYOUT(
//╷         ╷         ╷         ╷         ╷         ╷
              QK_RBT,   _______,  _______,  _______,  _______,     _______,  _______,  _______,  _______,  QK_RBT,
              _______,  _______,  _______,  _______,  _______,     _______,  _______,  _______,  _______,  _______,
   QK_BOOT,   _______,  _______,  _______,  _______,  _______,     _______,  _______,  _______,  _______,  _______,  QK_BOOT,
                                  _______,  _______,  _______,     _______,  _______,  _______
   ),
};
