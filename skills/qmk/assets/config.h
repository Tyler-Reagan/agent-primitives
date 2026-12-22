// keymap-level config.h template
#pragma once

// ── Vial (if Q4 = yes) ───────────────────────────────────────────────────────
// Replace the zero UID: python3 util/vial_generate_keyboard_uid.py (vial-qmk root)
#define VIAL_KEYBOARD_UID { 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00 }
#define VIAL_UNLOCK_COMBO_ROWS { 0, 4 }   // adjust to two accessible matrix positions
#define VIAL_UNLOCK_COMBO_COLS { 0, 0 }
#define DYNAMIC_KEYMAP_LAYER_COUNT 6       // layers editable in Vial; each costs EEPROM

// ── Tap-hold (if Q5 = yes) ───────────────────────────────────────────────────
#define TAPPING_TERM 200
#define PERMISSIVE_HOLD
#define RETRO_TAPPING
#define QUICK_TAP_TERM 120
// #define FLOW_TAP_TERM 150   // uncomment if accidental modifier triggers occur

// ── Lock keys ────────────────────────────────────────────────────────────────
#undef LOCKING_SUPPORT_ENABLE
#undef LOCKING_RESYNC_ENABLE
