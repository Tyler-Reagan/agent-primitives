import contextlib
import io
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))

import qmk_check  # noqa: E402

KB = os.path.join(HERE, "fixtures", "kb")


def run(*args):
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        code = qmk_check.main(list(args))
    return code, out.getvalue()


class Parsing(unittest.TestCase):
    def test_split_args_respects_nesting(self):
        self.assertEqual(qmk_check.split_args("KC_A, MT(MOD_LSFT, KC_B), S(KC_1),"),
                         ["KC_A", "MT(MOD_LSFT, KC_B)", "S(KC_1)"])

    def test_keymap_layers(self):
        layers = qmk_check.keymap_c_layers(os.path.join(KB, "keymaps", "a", "keymap.c"))
        self.assertEqual(layers, [("0", "LAYOUT", 4), ("1", "LAYOUT_alias", 3)])

    def test_layout_lengths_with_alias(self):
        self.assertEqual(qmk_check.layout_lengths(KB), {"LAYOUT": 4, "LAYOUT_alias": 4})

    def test_strip_c_comments_preserves_line_numbers(self):
        stripped = qmk_check.strip_c_comments("a\n/* line2\nline3 */\nisLeftHand\n")
        self.assertEqual(stripped.splitlines()[3], "isLeftHand")


class Report(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.code, cls.out = run(KB)

    def test_exit_code(self):
        self.assertEqual(self.code, 1)

    def test_info_json_next_to_keyboard_json(self):
        self.assertIn("ERROR info.json next to keyboard.json", self.out)

    def test_per_layer_counts(self):
        self.assertIn("OK    keymaps/a layer 0: 4 args", self.out)
        self.assertIn("ERROR keymaps/a layer 1: LAYOUT_alias has 3 args, layout has 4", self.out)
        self.assertIn("OK    keymaps/j/keymap.json layer 0: 4 keys", self.out)
        self.assertIn("ERROR keymaps/j/keymap.json layer 1: 1 keys, LAYOUT has 4", self.out)

    def test_removed_api_outside_comments(self):
        self.assertIn("keymaps/a/keymap.c:7: isLeftHand was removed", self.out)

    def test_feature_and_vial_findings(self):
        self.assertIn("uses media/consumer keycodes but EXTRAKEY is not enabled", self.out)
        self.assertIn("MT(..., KC_LPRN): the tap keycode is masked", self.out)
        self.assertIn("VIAL_KEYBOARD_UID is the all-zero placeholder", self.out)
        self.assertIn("ERROR keymaps/a enables Vial but has no vial.json", self.out)

    def test_not_a_keyboard(self):
        code, out = run(HERE)
        self.assertEqual(code, 2)


if __name__ == "__main__":
    unittest.main()
