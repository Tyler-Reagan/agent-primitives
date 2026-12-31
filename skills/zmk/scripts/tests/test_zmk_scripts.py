import contextlib
import importlib
import io
import os
import shutil
import sys
import tempfile
import unittest
from unittest import mock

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


    def test_installed_pyyaml_is_ignored(self):
        fake = mock.Mock(safe_load=mock.Mock(return_value={}))
        try:
            with mock.patch.dict(sys.modules, {"yaml": fake}):
                importlib.reload(zmkconfig)
                west = zmkconfig.read_west(os.path.join(FIX, "main_ok"))
            self.assertEqual(west["projects"][0]["name"], "zmk")
        finally:
            importlib.reload(zmkconfig)


    def test_unsupported_syntax_exits_2_instead_of_dropping_targets(self):
        for line in ("  - {board: x, shield: y}\n", "  - &a\n    board: x\n", "  - *a\n",
                     "  - board: x\n    cmake-args: >-\n"):
            for main in (zmk_check.main, zmk_build.main):
                with self.subTest(line=line, main=main.__module__), tempfile.TemporaryDirectory() as tmp:
                    repo = shutil.copytree(os.path.join(FIX, "main_ok"), os.path.join(tmp, "r"))
                    with open(os.path.join(repo, "build.yaml"), "w") as fh:
                        fh.write("include:\n" + line)
                    with contextlib.redirect_stdout(io.StringIO()) as out:
                        self.assertEqual(main([repo]), 2)
                    self.assertIn("unsupported YAML", out.getvalue())
        data = zmkconfig.parse_yaml_subset("a: '{x}'\nb: \"*y\"\nc: -DX=&{*|>\nd: https://x/?a=1&b=*\n")
        self.assertEqual(data, {"a": "{x}", "b": "*y", "c": "-DX=&{*|>", "d": "https://x/?a=1&b=*"})

    def test_reads_like_yaml(self):
        for text, want in (
                (r'a: "-DN=\"My Board\" C:\\x"  # c', {"a": '-DN="My Board" C:\\x'}),
                ("a: 'it''s # not a comment'  # c", {"a": "it's # not a comment"}),
                ("a: Bob's  # c", {"a": "Bob's"}),
                ('a: -DX="y # z"', {"a": '-DX="y'}),
                ('a: ["x,y", \'z # w\', v,]  # c', {"a": ["x,y", "z # w", "v"]}),
                ('- "a # b"  # c', ["a # b"]),
                ("a: 0012345", {"a": "0012345"}),
                ("a: x\ty", {"a": "x\ty"}),
                ("a: 1\n\u00a0b: 2", {"a": "1", "\u00a0b": "2"}),
                ("\t# c\n---\na: 1\n...\n", {"a": "1"})):
            with self.subTest(text=text):
                self.assertEqual(zmkconfig.parse_yaml_subset(text), want)

    def test_refuses_what_it_cannot_read(self):
        for text in (
                "include:\n  - board: a\n    shield: l\n   - board: a\n     shield: r\n",
                "  a: 1\nb: 2\n",
                "a: x\n  y\n",
                "- x\n  y\n",
                'a: "x\nb: y"\n',
                "a: 'x\n",
                'a: "x" y\n',
                'a: "\\n"\n',
                "a: [x,\n  y]\n",
                "a: [x,\ny: z]\n",
                "a: [[x]]\n",
                "a:\n  <<:\n    b: 1\n",
                "a: !!str x\n",
                "- !t\n  a: 1\n",
                "a: - x\n",
                "- - x\n",
                "? a\n: b\n",
                "a: b: c\n",
                "a: 1\n---\nb: 2\n",
                "a: 1\n...\nb: 2\n",
                "--- a: 1\n",
                "a: 1\na: 2\n",
                "- a: 1\n  a: 2\n",
                "a:\n\tb: 1\n",
                "a:\n  b: 1\n  \tc: 2\n",
                "a:\n  - x\n  -\ty\n",
                "---\n---\na: 1\n",
                'a: [?"x"]\n',
                'a: [ :"x"]\n',
                'a: [# "x" ]\n',
                "a: [x{y}]\n"):
            with self.subTest(text=text), self.assertRaises(ValueError):
                zmkconfig.parse_yaml_subset(text)

    def test_byte_order_mark(self):
        with tempfile.TemporaryDirectory() as tmp:
            with open(os.path.join(tmp, "build.yaml"), "w", encoding="utf-8-sig") as fh:
                fh.write("include:\n  - board: x\n")
            self.assertEqual([t["board"] for t in zmkconfig.read_build_targets(tmp)], ["x"])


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

    def test_unresolved_macro_skips_but_parameters_count(self):
        tmp = tempfile.mkdtemp()
        try:
            repo = os.path.join(tmp, "r")
            shutil.copytree(os.path.join(FIX, "main_ok"), repo)
            with open(os.path.join(repo, "config", "tiny.keymap"), "w") as fh:
                fh.write('#include "keys.h"\n/ { keymap { compatible = "zmk,keymap";\n'
                         "  after_none { bindings = <&kp A &trans ___ &none>; };\n"
                         "  after_kp { bindings = <&kp A ___ &bt BT_CLR ___>; };\n"
                         "  params { bindings = <&kp A &bt BT_SEL 0 &rgb_ug RGB_COLOR_HSB(1, 2, 3)>; };\n"
                         "}; };\n")
            _, out = run_check(repo)
            self.assertIn("SKIP  tiny.keymap layer after_none", out)
            self.assertIn("SKIP  tiny.keymap layer after_kp", out)
            self.assertIn("ERROR tiny.keymap layer params: 3 bindings", out)
        finally:
            shutil.rmtree(tmp)

    def test_removed_kconfig_prefix_and_comments(self):
        tmp = tempfile.mkdtemp()
        try:
            repo = os.path.join(tmp, "r")
            shutil.copytree(os.path.join(FIX, "main_ok"), repo)
            with open(os.path.join(repo, "config", "tiny.conf"), "w") as fh:
                fh.write("CONFIG_BOARD_ENABLE_DCDC=y\n# CONFIG_WS2812_STRIP=y\n")
            _, out = run_check(repo)
            self.assertIn("BOARD_ENABLE_DCDC is moved", out)
            self.assertNotIn("CONFIG_WS2812_STRIP", out)
        finally:
            shutil.rmtree(tmp)

    def test_workflow_without_zmk_pin_is_not_a_match(self):
        rep = zmk_check.Report()
        zmk_check.check_workflow(os.path.join(FIX, "main_ok"), {"revision": None, "version": "main"}, rep)
        self.assertIn("no zmk pin to compare", rep.lines[0])
        self.assertNotIn("matches", rep.lines[0])

    def test_legacy_board_suggestion(self):
        rep = zmk_check.Report()
        zmk_check.check_boards({"version": "main", "targets": [
            {"board": "nice_nano_v2", "artifact": "a"}]}, rep)
        self.assertIn("use 'nice_nano//zmk'", rep.lines[0])


class Build(unittest.TestCase):
    def test_workspace_updates_every_build_and_survives_offline(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = io.StringIO()
            with mock.patch.object(zmk_build, "docker", side_effect=[0, 0]) as docker, \
                    contextlib.redirect_stdout(out):
                self.assertEqual(zmk_build.setup_workspace("img", tmp, tmp, "digest", False), 0)
                self.assertEqual(zmk_build.setup_workspace("img", tmp, tmp, "digest", False), 0)
            self.assertEqual(docker.call_count, 2)

            def fail(*args, **kwargs):
                open(kwargs["log_path"], "w").close()
                return 1

            with mock.patch.object(zmk_build, "docker", side_effect=fail), contextlib.redirect_stdout(out):
                self.assertEqual(zmk_build.setup_workspace("img", tmp, tmp, "digest", False), 0)
                self.assertEqual(zmk_build.setup_workspace("img", tmp, tmp, "other", False), 1)
            self.assertIn("may be stale", out.getvalue())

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
        with self.assertRaises(SystemExit) as raised, contextlib.redirect_stderr(io.StringIO()):
            zmk_build.select(targets, ["nope"])
        self.assertEqual(raised.exception.code, 2)


if __name__ == "__main__":
    unittest.main()
