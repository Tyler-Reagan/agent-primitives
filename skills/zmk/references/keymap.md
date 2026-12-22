# ZMK keymap behaviors

Syntax is the same on main and v0.3 unless noted. Full docs: zmk.dev/docs/keymaps.

## File skeleton

```c
#include <behaviors.dtsi>
#include <dt-bindings/zmk/keys.h>
#include <dt-bindings/zmk/bt.h>        // &bt
#include <dt-bindings/zmk/outputs.h>   // &out
#include <dt-bindings/zmk/pointing.h>  // &mkp &mmv &msc, needs CONFIG_ZMK_POINTING=y

/ {
    combos { compatible = "zmk,combos"; /* ... */ };
    behaviors { /* custom instances */ };
    keymap {
        compatible = "zmk,keymap";
        base { display-name = "Base"; bindings = < ... >; };
    };
};
```

`mouse.h` still exists on main as a one-line shim that includes `pointing.h`; prefer `pointing.h`. Every layer needs exactly as many bindings as the physical layout has keys (`scripts/zmk_check.py` counts them). `#define` before `#include <behaviors.dtsi>` can omit/keep behaviors for Studio builds (`ZMK_BEHAVIORS_OMIT_KT`).

## Hold-tap

| Built-in | Hold / tap | Default flavor |
|---|---|---|
| `&mt LSHFT A` | modifier / key | `hold-preferred` |
| `&lt NAV SPACE` | layer / key | `tap-preferred` |

Flavors: `hold-preferred` (hold on timeout or any other key press), `balanced` (hold on timeout or another key pressed *and released*), `tap-preferred` (hold on timeout only), `tap-unless-interrupted` (hold only if another key is pressed before timeout). `tapping-term-ms` defaults to 200. QMK analogues: hold-preferred ≈ `HOLD_ON_OTHER_KEY_PRESS`, balanced ≈ `PERMISSIVE_HOLD`, tap-preferred = QMK default.

```c
hm: home_row_mod {
    compatible = "zmk,behavior-hold-tap";
    #binding-cells = <2>;
    flavor = "balanced";
    tapping-term-ms = <280>;
    quick-tap-ms = <175>;              // re-tap within this = tap (key repeat)
    require-prior-idle-ms = <150>;     // fast typing = tap; ignores modifier keys
    hold-trigger-key-positions = <5 6 7 8 9 15 16 17 18 19 30 31 32>;  // opposite hand + thumbs
    hold-trigger-on-release;           // decide positional hold on release (lets you stack mods)
    bindings = <&kp>, <&kp>;
};
```

Override a built-in in place: `&mt { flavor = "tap-preferred"; };`. A hold-tap passes one parameter to each side, so `&bt BT_SEL 0` (two cells) cannot be a side: wrap it in a zero-parameter macro.

## Layers and modifiers

`&mo L`, `&to L` (enable L, disable all but default), `&tog L`, `&sl L` (sticky layer), `&sk LSHFT` (sticky key: `release-after-ms`, `quick-release`, `lazy`, `ignore-modifiers`), `&kt` (key toggle), `&trans`, `&none`. Conditional layers (`compatible = "zmk,conditional-layers"`, `if-layers`/`then-layer`) give a tri-layer.

## Combos

```c
combos {
    compatible = "zmk,combos";
    combo_esc { key-positions = <0 1>; bindings = <&kp ESC>; timeout-ms = <50>; layers = <0>; };
};
```

Positions are 0-based in physical-layout order (row by row, left to right, both halves). `require-prior-idle-ms` and `slow-release` are per combo. `CONFIG_ZMK_COMBO_MAX_PRESSED_COMBOS` (default 4) still applies; `MAX_COMBOS_PER_KEY`/`MAX_KEYS_PER_COMBO` are deprecated on main and computed from devicetree (a set value only triggers a warning). Source-local behaviors (`&bootloader`, `&sys_reset`) in a combo always run on the central.

## Tap-dance, mod-morph, macros

```c
td_q: tap_dance_q { compatible = "zmk,behavior-tap-dance"; #binding-cells = <0>;
    tapping-term-ms = <200>; bindings = <&kp Q>, <&kp ESC>; };

bspc_del: backspace_delete { compatible = "zmk,behavior-mod-morph"; #binding-cells = <0>;
    bindings = <&kp BSPC>, <&kp DEL>; mods = <(MOD_LSFT|MOD_RSFT)>; keep-mods = <(MOD_RSFT)>; };

ZMK_MACRO(arrow, wait-ms = <30>; tap-ms = <40>; bindings = <&macro_tap &kp MINUS &kp LS(DOT)>;)
```

Macro controls: `&macro_tap`, `&macro_press`, `&macro_release`, `&macro_pause_for_release`, `&macro_wait_time N`, `&macro_tap_time N`; one/two-parameter macros use `zmk,behavior-macro-one-param`/`two-param` with `&macro_param_1to1` etc.

## System behaviors

| Binding | Needs |
|---|---|
| `&bt BT_SEL 0`, `BT_CLR`, `BT_CLR_ALL`, `BT_NXT`, `BT_PRV`, `BT_DISC 1` | `bt.h` |
| `&out OUT_USB` / `OUT_BLE` / `OUT_TOG` | `outputs.h` |
| `&mkp LCLK`, `&mmv MOVE_UP`, `&msc SCRL_DOWN` | `pointing.h`, `CONFIG_ZMK_POINTING=y` |
| `&sys_reset`, `&bootloader` | act on the half they are pressed on; on main `&bootloader` relies on boot retention |
| `&soft_off` | `hold-time-ms`; wake needs a wakeup source in devicetree |
| `&studio_unlock` | Studio builds; unlocks the keyboard so Studio may edit it |
| `&caps_word`, `&key_repeat`, `&gresc` | none |

Encoders: `sensor-bindings = <&inc_dec_kp C_VOL_UP C_VOL_DN>;` per layer, or a custom `zmk,behavior-sensor-rotate`.

## Studio and the .keymap file

Once Studio has saved a change, later edits to the `.keymap` file are not applied: the stored Studio keymap wins until "Restore Stock Settings" in the Studio UI (or a `settings_reset` flash, which also drops bonds). Add new empty layers in the `.keymap` if Studio should have room to use them; Studio cannot add layers beyond devicetree.

## Keycode gotchas (`dt-bindings/zmk/keys.h`)

- Keycodes are US-QWERTY HID positions (host layout decides output). Numbers are `N0`–`N9` (not `0`–`9`); keypad is `KP_N0`–`KP_N9`, `KP_PLUS`, `KP_MINUS`, `KP_MULTIPLY`, `KP_DIVIDE`, `KP_ENTER`, `KP_DOT`.
- Non-obvious aliases: `BSPC`, `RET`, `SQT` (`'`), `SEMI` (`;`), `FSLH` (`/`), `BSLH` (`\`), `GRAVE` (`` ` ``), `LBKT` (`[`), `RBKT` (`]`), `PSCRN`, `SLCK`, `PG_UP`/`PG_DN`, `K_APP`.
- Standalone mods: `LSHFT`/`RSHFT`, `LCTRL`/`RCTRL`, `LALT`/`RALT`, `LGUI`/`RGUI`.
- Media/consumer: `C_VOL_UP`, `C_VOL_DN`, `C_MUTE`, `C_PP`, `C_NEXT`, `C_PREV`, `C_STOP`, `C_BRI_UP`, `C_BRI_DN`, `C_EJECT`, `C_SLEEP`.
- Modifier wrapping: `LS(...)`/`LC(...)`/`LA(...)`/`LG(...)` (and `RS`/`RC`/`RA`/`RG`), nestable (`&kp LG(LS(N4))`), and valid on the tap side of `&mt`/`&lt` (`&lt 1 LS(TAB)`). Shifted symbols wrap the base key: `!` = `LS(N1)`, `_` = `LS(MINUS)`, `:` = `LS(SEMI)`, `"` = `LS(SQT)`, `?` = `LS(FSLH)`, `~` = `LS(GRAVE)`.
