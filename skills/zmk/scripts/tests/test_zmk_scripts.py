import contextlib
import io
import os
import shutil
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))

import zmk_build  # noqa: E402
import zmk_check  # noqa: E402
import zmkconfig  # noqa: E402

FIX = os.path.join(HERE, "fixtures")


def run_check(repo):
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        code = zmk_check.main([repo])
    return code, out.getvalue()


class YamlSubset(unittest.TestCase):
    def test_nested_and_sequences(self):
        data = zmkconfig.parse_yaml_subset(
            "---\nmanifest:\n  remotes:\n    - name: a  # c\n      url-base: 'https://x/y'\n"
            "  projects:\n    - name: zmk\n      revision: abc\n      import: app/west.yml\n"
            "  self:\n    path: config\n")
        m = data["manifest"]
        self.assertEqual(m["remotes"], [{"name": "a", "url-base": "https://x/y"}])
        self.assertEqual(m["projects"][0]["import"], "app/west.yml")
        self.assertEqual(m["self"], {"path": "config"})

    def test_flow_list_and_hash_in_value(self):
        data = zmkconfig.parse_yaml_subset('board: [ "a", b ]\nurl: https://x/#frag\n')
        self.assertEqual(data["board"], ["a", "b"])
        self.assertEqual(data["url"], "https://x/#frag")

    def test_subset_matches_fixture_files(self):
        targets = zmkconfig.read_build_targets(os.path.join(FIX, "main_ok"))
        self.assertEqual([t["board"] for t in targets], ["nice_nano//zmk"] * 3)


class Targets(unittest.TestCase):
    def test_artifact_names_mirror_ci(self):
        self.assertEqual(zmkconfig.artifact_name({"board": "nice_nano//zmk", "shield": "tiny_left"}),
                         "tiny_left-nice_nano__zmk-zmk")
        self.assertEqual(zmkconfig.artifact_name({"board": "x", "artifact-name": "y"}), "y")

    def test_matrix_cross_product_plus_include(self):
        targets = zmkconfig.read_build_targets(os.path.join(FIX, "v03_bad"))
        self.assertEqual([(t["board"], t["shield"]) for t in targets], [
            ("nice_nano_v2", "corne_left"), ("nice_nano_v2", "corne_right"),
            ("nice_nano/nrf52840/zmk", "settings_reset")])


class Version(unittest.TestCase):
    def test_main_by_board_ids(self):
        self.assertEqual(zmkconfig.detect_version(os.path.join(FIX, "main_ok"))["version"], "main")

    def test_conflicting_signals(self):
        info = zmkconfig.detect_version(os.path.join(FIX, "v03_bad"))
        self.assertEqual(info["version"], "v0.3")  # west.yml wins
        self.assertTrue(info["conflict"])


class Check(unittest.TestCase):
    def test_main_ok_counts_bindings(self):
        code, out = run_check(os.path.join(FIX, "main_ok"))
        self.assertIn("OK    tiny.keymap layer base: 4 bindings", out)
        self.assertIn("ERROR tiny.keymap layer short_layer: 3 bindings, layout has 4 keys", out)
        self.assertEqual(code, 1)

    def test_v03_bad_findings(self):
        code, out = run_check(os.path.join(FIX, "v03_bad"))
        self.assertEqual(code, 1)
        self.assertIn("version signals disagree", out)
        self.assertIn("remote 'm165437' is not declared", out)
        self.assertIn("nice-view-gem: no revision: of its own, so it resolves to 'main'", out)
        self.assertIn("revision 'main' is a branch name", out)
        self.assertIn("SKIP  no .keymap", out)

    def test_v03_board_and_workflow_errors(self):
        tmp = tempfile.mkdtemp()
        try:
            repo = os.path.join(tmp, "r")
            shutil.copytree(os.path.join(FIX, "v03_bad"), repo)
            with open(os.path.join(repo, "build.yaml"), "w") as fh:
                fh.write("include:\n  - board: nice_nano/nrf52840/zmk\n    shield: corne_left\n")
            os.remove(os.path.join(repo, "build.yaml"))
            with open(os.path.join(repo, "build.yaml"), "w") as fh:
                fh.write("include:\n  - board: nice_nano_v2\n    shield: corne_right\n"
                         "    snippet: studio-rpc-usb-uart\n")
            code, out = run_check(repo)
            self.assertIn("uses build-user-config.yml@main but ZMK is v0.3", out)
            self.assertIn("Studio snippet on what looks like a peripheral", out)
        finally:
            shutil.rmtree(tmp)

    def test_flat_board_and_removed_kconfig_on_main(self):
        tmp = tempfile.mkdtemp()
        try:
            repo = os.path.join(tmp, "r")
            shutil.copytree(os.path.join(FIX, "main_ok"), repo)
            with open(os.path.join(repo, "build.yaml"), "a") as fh:
                fh.write("  - board: nice_nano/nrf52840/zmk\n    shield: tiny_left\n"
                         "  - board: xiao_ble\n    shield: tiny_left\n"
                         "  - board: xiao_ble/nrf52840\n    shield: tiny_left\n")
            with open(os.path.join(repo, "config", "tiny.conf"), "w") as fh:
                fh.write("CONFIG_NFCT_PINS_AS_GPIOS=y\n")
            code, out = run_check(repo)
            self.assertIn("flat board ID 'xiao_ble' on ZMK main; add the //zmk variant", out)
            self.assertIn("board 'xiao_ble/nrf52840' has no zmk variant", out)
            self.assertIn("ERROR build.yaml mixes flat (v0.3) and qualified (main) board IDs", out)
            self.assertIn("CONFIG_NFCT_PINS_AS_GPIOS is removed", out)
            self.assertEqual(code, 1)
        finally:
            shutil.rmtree(tmp)

    def test_legacy_board_suggestion(self):
        rep = zmk_check.Report()
        zmk_check.check_boards({"version": "main", "targets": [
            {"board": "nice_nano_v2", "artifact": "a"}]}, rep)
        self.assertIn("use 'nice_nano//zmk'", rep.lines[0])


class Build(unittest.TestCase):
    def test_command_mirrors_workflow(self):
        t = {"board": "nice_nano//zmk", "shield": "tiny_left nice_view_adapter nice_view",
             "snippet": "studio-rpc-usb-uart", "cmake-args": "-DCONFIG_ZMK_STUDIO=y -DX=\"a b\"",
             "artifact": "tiny_left"}
        cmd = zmk_build.build_command(t, True, "out/r")
        self.assertIn("west build -s zmk/app -d /ws/out/r/build/tiny_left -p always -b nice_nano//zmk", cmd)
        self.assertIn("-S studio-rpc-usb-uart -- -DZMK_CONFIG=/ws/out/r/config", cmd)
        self.assertIn("'-DSHIELD=tiny_left nice_view_adapter nice_view'", cmd)
        self.assertIn("-DZMK_EXTRA_MODULES=/repo", cmd)
        self.assertIn("'-DX=a b'", cmd)

    def test_first_error_skips_noise(self):
        lines = ["[1/9] Building", "ninja: build stopped: subcommand failed.",
                 "-- Found devicetree overlay", "devicetree error: /keymap: undefined node label 'foo'",
                 "more", "FAILED: x"]
        line_no, excerpt = zmk_build.first_error(lines)
        self.assertEqual(line_no, 4)
        self.assertIn("undefined node label", excerpt)

    def test_first_error_board_not_found(self):
        lines = ["-- Board: x", "No board named 'seeeduino_xiao_ble' found.", "nrf52dk", "CMake Error at boards.cmake:228 (message):",
                 "  Invalid BOARD; see above."]
        self.assertEqual(zmk_build.first_error(lines)[0], 2)

    def test_first_error_compiler(self):
        lines = ["cc -Werror=implicit -c x.c", "x.c:3:1: error: 'lv_canvas_draw_rect' undeclared", "FAILED: y"]
        self.assertEqual(zmk_build.first_error(lines)[0], 2)

    def test_select_by_index_and_name(self):
        targets = [{"artifact": "a", "shield": "s1"}, {"artifact": "b", "shield": "s2"}]
        self.assertEqual([i for i, _ in zmk_build.select(targets, ["2", "a"])], [2, 1])
        with self.assertRaises(SystemExit):
            zmk_build.select(targets, ["nope"])


if __name__ == "__main__":
    unittest.main()
