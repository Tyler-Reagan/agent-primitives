import contextlib
import io
import os
import sys
import tempfile
import unittest
from unittest import mock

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


def write(root, path, text=""):
    path = os.path.join(root, path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as fh:
        fh.write(text)


class TempTree(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.tmp = tmp.name

    def test_qmk_home_reports_one_sided_files_and_wrong_kb(self):
        write(self.tmp, "mine/keyboard.json", "{}")
        write(self.tmp, "mine/keymaps/new/keymap.c")
        write(self.tmp, "home/keyboards/v/kb/keyboard.json", "{}")
        write(self.tmp, "home/keyboards/v/kb/keymaps/old/keymap.c")
        args = (os.path.join(self.tmp, "mine"), "--qmk-home", os.path.join(self.tmp, "home"), "--no-doctor", "--kb")
        done = mock.Mock(returncode=0, stdout="", stderr="")
        with mock.patch.object(qmk_check.shutil, "which", return_value="qmk"), \
                mock.patch.object(qmk_check.subprocess, "run", return_value=done):
            _, out = run(*args, "v/kb")
            code, wrong = run(*args, "v/nope")
        self.assertIn("keymaps/new (only here)", out)
        self.assertIn("keymaps/old (only in QMK home)", out)
        self.assertEqual(code, 1)
        self.assertIn("does not exist; check --kb", wrong)

    def test_features_from_parent_folders(self):
        write(self.tmp, "v/info.json", '{"features": {"extrakey": true}}')
        write(self.tmp, "v/rules.mk", "COMBO_ENABLE = yes\nTAP_DANCE_ENABLE = yes\n")
        write(self.tmp, "v/kb/keyboard.json", "{}")
        write(self.tmp, "v/kb/rules.mk", "TAP_DANCE_ENABLE = no\n")
        write(self.tmp, "v/kb/keymaps/a/keymap.c", "KC_MUTE COMBO(x) TD(0)")
        _, out = run(os.path.join(self.tmp, "v", "kb"))
        self.assertNotIn("EXTRAKEY is not enabled", out)
        self.assertNotIn("COMBO_ENABLE", out)
        self.assertIn("TAP_DANCE_ENABLE is not enabled", out)

    def test_explicit_off_beats_parent_and_vial_default(self):
        write(self.tmp, "v/info.json", '{"features": {"extrakey": true}}')
        write(self.tmp, "v/kb/keyboard.json", "{}")
        write(self.tmp, "v/kb/keymaps/a/keymap.json", '{"config": {"features": {"extrakey": false}}}')
        write(self.tmp, "v/kb/keymaps/a/rules.mk", "VIAL_ENABLE = yes\nTAP_DANCE_ENABLE = no\n")
        write(self.tmp, "v/kb/keymaps/a/keymap.c", "KC_MUTE COMBO(x) TD(0)")
        _, out = run(os.path.join(self.tmp, "v", "kb"))
        self.assertIn("EXTRAKEY is not enabled", out)
        self.assertIn("TAP_DANCE_ENABLE is not enabled", out)
        self.assertNotIn("COMBO_ENABLE", out)

    def test_invalid_json_exits_2_with_message(self):
        write(self.tmp, "keyboard.json", "{\n\n  // note\n  oops\n}")
        code, out = run(self.tmp)
        self.assertEqual(code, 2)
        self.assertIn("keyboard.json: invalid JSON", out)
        self.assertIn("line 4", out)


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
