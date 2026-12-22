import contextlib
import importlib.util
import io
import json
import tempfile
import types
import unittest
from pathlib import Path
from unittest import mock

DIGEST_PATH = Path(__file__).resolve().parents[1] / "digest.py"
spec = importlib.util.spec_from_file_location("digest", DIGEST_PATH)
digest = importlib.util.module_from_spec(spec)
spec.loader.exec_module(digest)


def _issue(key, summary, itype="Story", status="Done", parent_key="", parent_type="", parent_summary="", created="2026-01-01T00:00:00Z", resolved="2026-02-01T00:00:00Z"):
    fields = {
        "summary": summary,
        "issuetype": {"name": itype},
        "status": {"name": status},
        "created": created,
        "resolutiondate": resolved,
        "labels": [],
    }
    if parent_key:
        fields["parent"] = {
            "key": parent_key,
            "fields": {"summary": parent_summary, "issuetype": {"name": parent_type}},
        }
    return {"key": key, "fields": fields}


class TestDigest(unittest.TestCase):
    def test_adf_text_and_clean(self):
        adf = {
            "type": "doc",
            "content": [
                {"type": "paragraph", "content": [{"type": "text", "text": "Cut latency 400ms -> 80ms"}]},
                {"type": "paragraph", "content": [{"type": "text", "text": "See https://internal.corp/runbook"}]},
            ],
        }
        self.assertEqual(digest.clean(adf, 200), "Cut latency 400ms → 80ms See")
        self.assertIn("400ms -> 80ms", digest.metrics(adf))

    def test_blocklist_dot_prefix_and_frontmatter(self):
        with tempfile.TemporaryDirectory() as td:
            redact = Path(td) / "redact.txt"
            redact.write_text("# comment\n.acme.com\nProjectX\nre:secret-[0-9]+\n")
            note = Path(td) / "harvest.md"
            note.write_text(
                "---\n"
                "since: 2026-01-01\n"
                "until: 2026-03-01\n"
                "source: gitlab @tyler\n"
                "---\n"
                "Shipped api.acme.com and ProjectX for @alice with secret-42\n"
            )
            buf = io.StringIO()
            args = types.SimpleNamespace(file=str(note), redact=str(redact))
            with mock.patch.object(digest, "DEFAULT_REDACT_FILE", Path(td) / "missing.txt"), \
                 mock.patch.object(digest, "git_toplevel", return_value=Path(td)), \
                 contextlib.redirect_stdout(buf):
                with self.assertRaises(SystemExit) as cm:
                    digest.cmd_check(args)
            out = buf.getvalue()
            self.assertEqual(cm.exception.code, 1)
            self.assertNotIn("@tyler", out)
            self.assertIn("at-handle: @alice", out)
            self.assertIn("blocklist(redact.txt): .acme.com", out)
            self.assertIn("blocklist(redact.txt): ProjectX", out)
            self.assertIn("blocklist(redact.txt): secret-42", out)

            # Auto-loads .harvest-redact.txt from the target file's repo even when cwd differs
            repo_redact = Path(td) / ".harvest-redact.txt"
            repo_redact.write_text("ProjectX\n")
            buf2 = io.StringIO()
            args2 = types.SimpleNamespace(file=str(note), redact=None)
            with mock.patch.object(digest, "DEFAULT_REDACT_FILE", Path(td) / "missing.txt"), \
                 mock.patch.object(digest, "git_toplevel", side_effect=lambda cwd=None: Path(td) if cwd else Path("/nonexistent")), \
                 contextlib.redirect_stdout(buf2):
                with self.assertRaises(SystemExit):
                    digest.cmd_check(args2)
            self.assertIn("blocklist(.harvest-redact.txt): ProjectX", buf2.getvalue())

    def test_enrich_jira_survives_bogus_keys_and_uses_allowed_search_fields(self):
        allowed_search_fields = {"summary", "issuetype", "status", "labels", "assignee", "priority", "reporter", "description"}
        search_calls = []

        def fake_view(key, fields):
            if key == "GPT-4":
                return None
            if key == "SW-10":
                return _issue("SW-10", "Build cache", "Task", parent_key="SW-1", parent_type="Epic", parent_summary="Fast IO")
            if key == "SW-1":
                return _issue("SW-1", "Fast IO", "Epic", status="In Progress", resolved="")
            if key == "SW-20":
                return _issue("SW-20", "Subtask work", "Sub-task", parent_key="SW-19", parent_type="Story", parent_summary="Parent story")
            if key == "SW-19":
                return _issue("SW-19", "Parent story", "Story")
            if key == "SW-21":
                return _issue("SW-21", "Epic subtask", "Sub-task", parent_key="SW-18", parent_type="Story", parent_summary="Story under epic")
            if key == "SW-18":
                return _issue("SW-18", "Story under epic", "Story", parent_key="SW-1", parent_type="Epic", parent_summary="Fast IO")
            return None

        def fake_search(jql, fields):
            requested = {f.strip() for f in fields.split(",") if f.strip()}
            self.assertTrue(requested.issubset(allowed_search_fields), f"disallowed fields: {requested - allowed_search_fields}")
            search_calls.append((jql, fields))
            if jql == "parent = SW-1":
                return [_issue("SW-10", "Build cache", "Task"), _issue("SW-11", "Add metrics", "Task")]
            return [_issue("SW-99", "RFC: storage", "Task", resolved="")]

        with mock.patch.object(digest.shutil, "which", return_value="/usr/bin/acli"), \
             mock.patch.object(digest, "acli_view", side_effect=fake_view), \
             mock.patch.object(digest, "acli_search", side_effect=fake_search):
            info = digest.enrich_jira(["GPT-4", "SW-10", "SW-20", "SW-21"], "2026-01-01")

        self.assertTrue(info["ok"])
        self.assertIn("SW-10", info["issues"])
        self.assertIn("SW-19", info["issues"])
        self.assertNotIn("GPT-4", info["issues"])
        self.assertEqual(set(info["epics"].keys()), {"SW-1"})
        self.assertNotIn("SW-19", info["epics"])
        self.assertEqual(len(info["epic_children"]["SW-1"]), 2)
        self.assertEqual([x["key"] for x in info["resolved_extra"]], ["SW-99"])

        # Sub-task under standalone Story clusters as jira; Sub-task under Story->Epic rolls up 2 hops to epic
        self.assertEqual(digest.cluster_id_for({"jira_keys": ["SW-10"]}, info), ("epic", "SW-1"))
        self.assertEqual(digest.cluster_id_for({"jira_keys": ["SW-20"]}, info), ("jira", "SW-19"))
        self.assertEqual(digest.cluster_id_for({"jira_keys": ["SW-21"]}, info), ("epic", "SW-1"))

    def test_enrich_jira_reports_not_ok_when_acli_fails_with_no_keys(self):
        with mock.patch.object(digest.shutil, "which", return_value="/usr/bin/acli"), \
             mock.patch.object(digest, "acli_search", return_value=None):
            info = digest.enrich_jira([], "2026-01-01")
        self.assertFalse(info["ok"])

    def test_parse_git_log_and_render_digest(self):
        fake_log = (
            "@abc1234\t2026-02-10\tfeat: add SW-10 cache\n"
            " 3 files changed, 120 insertions(+), 15 deletions(-)\n"
        )
        with mock.patch.object(digest, "sh", return_value=fake_log) as sh_mock:
            items = digest.parse_git_log(Path("/tmp/repo"), "repo", "main", "2026-01-01", "a@b.com", until_date="2026-03-01")
        cmd = sh_mock.call_args[0][0]
        self.assertIn("--since=2026-01-01 00:00:00", cmd)
        self.assertIn("--before=2026-03-01 00:00:00", cmd)
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["jira_keys"], ["SW-10"])
        self.assertEqual((items[0]["files"], items[0]["add"], items[0]["rem"]), (3, 120, 15))

        jira_info = {"ok": True, "issues": {}, "epics": {}, "epic_children": {}, "resolved_extra": [
            {"key": "SW-99", "summary": "Write RFC", "type": "Task", "status": "Done", "created": "", "resolved": "", "age_days": 0, "labels": [], "parent_key": "", "parent_summary": "", "parent_type": "", "description": ""}
        ]}
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            digest.render_digest(items, [], digest.Counter(), jira_info, "# header", 240, "2026-01-01")
        out = buf.getvalue()
        self.assertIn("- SW-99 [Task] Write RFC\n", out)

    def test_lookback_counts_major_items_current_quarter_and_childless_epic(self):
        prior = [
            {"iid": "1", "proj": "repo", "title": "Init", "description": "", "branch": "", "created": "2025-11-01", "merged": "2025-11-05", "open_days": 4, "commits": 2, "files": 2, "add": 50, "rem": 0, "notes": 0, "labels": [], "milestone": "", "jira_keys": ["SW-1"]},
        ]
        window = [
            {"iid": "2", "proj": "repo", "title": "Big epic PR", "description": "", "branch": "", "created": "2026-02-01", "merged": "2026-02-05", "open_days": 4, "commits": 6, "files": 10, "add": 400, "rem": 50, "notes": 0, "labels": [], "milestone": "", "jira_keys": ["SW-1"]},
            {"iid": "3", "proj": "repo", "title": "Small fix", "description": "", "branch": "", "created": "2026-02-10", "merged": "2026-02-10", "open_days": 0, "commits": 1, "files": 1, "add": 5, "rem": 2, "notes": 0, "labels": [], "milestone": "", "jira_keys": []},
        ]
        jira_info = {
            "ok": True,
            "issues": {"SW-1": {"key": "SW-1", "summary": "Platform", "type": "Epic", "status": "In Progress", "created": "2025-10-01", "resolved": "", "age_days": 150, "labels": [], "parent_key": "", "parent_summary": "", "parent_type": "", "description": ""}},
            "epics": {"SW-1": {"key": "SW-1", "summary": "Platform", "type": "Epic", "status": "In Progress", "created": "2025-10-01", "resolved": "", "age_days": 150, "labels": [], "parent_key": "", "parent_summary": "", "parent_type": "", "description": ""}},
            "epic_children": {},
            "resolved_extra": [],
        }
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            digest.render_digest(window, prior, digest.Counter(), jira_info, "# header", 240, "2026-01-01")
        out = buf.getvalue()
        self.assertIn("Arc (lookback): 2 MRs total", out)
        self.assertIn("lookback: 3 MRs across 2q", out)


if __name__ == "__main__":
    unittest.main()
