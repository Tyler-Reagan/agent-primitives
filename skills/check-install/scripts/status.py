#!/usr/bin/env python3
"""Read-only check for duplicate or broken agent-primitives skill installs and gitignore setup.

    status.py [--workspace DIR]

Prints JSON with scanned skill folders, discovered installs of agent-primitives skills, and
findings (broken symlinks, retired skill names, duplicate installs across shared folders, and
missing agent-pages/ gitignore). Python 3.9+, standard library only. Writes nothing.
"""
import argparse
import json
import os
import subprocess
import sys

sys.dont_write_bytecode = True

OUR_SKILLS = (
    "build-from-plan",
    "buy-in-doc",
    "check-install",
    "collect-seed",
    "debugging-and-error-recovery",
    "documentation-and-adrs",
    "eli5",
    "encode-guardrails",
    "find-unknowns",
    "git-workflow-and-versioning",
    "harden-boundaries",
    "magus",
    "make-pages",
    "plant-seed",
    "prune-dead-code",
    "quiz",
    "review-against-plan",
    "run-checks",
    "shipping-and-launch",
    "simplify-code",
    "simplify-tests",
    "source-driven-development",
    "test-driven-development",
    "unslop-agent-docs",
    "unslop-comments",
    "unslop-human-docs",
    "write-plan",
    "write-spec",
)
RETIRED_SKILLS = (
    "code-simplification",
    "deslop",
    "interview-me",
    "no-comments",
    "no-prose",
    "pathfinder",
    "setup-agent-primitives",
    "tighten-boundaries-and-types",
    "trim-test-bloat",
    "unslop",
)

USER_SKILL_DIRS = (
    "~/.agents/skills",
    "~/.claude/skills",
    "~/.cursor/skills",
    "~/.gemini/config/skills",
    "~/.config/opencode/skills",
)
WORKSPACE_SKILL_DIRS = (
    ".agents/skills",
    ".claude/skills",
    ".cursor/skills",
    ".opencode/skills",
)


def scan_dir(folder, scope, wanted):
    found = []
    if not os.path.isdir(folder):
        return found
    for entry in sorted(os.listdir(folder)):
        if entry not in wanted:
            continue
        full = os.path.join(folder, entry)
        broken = os.path.islink(full) and not os.path.exists(full)
        if broken or os.path.isfile(os.path.join(full, "SKILL.md")):
            found.append({
                "name": entry,
                "path": full,
                "realpath": None if broken else os.path.realpath(full),
                "scope": scope,
                "broken": broken,
                "retired": entry in RETIRED_SKILLS,
            })
    return found


def check_gitignore(workspace):
    try:
        res = subprocess.run(
            ["git", "-C", workspace, "check-ignore", "-q", "agent-pages/x"],
            capture_output=True,
            text=True,
        )
    except OSError:
        return None
    if res.returncode == 0:
        return True
    if res.returncode == 1:
        return False
    return None  # not a git repo


def main():
    parser = argparse.ArgumentParser(description="Check agent-primitives skill installs (read-only).")
    parser.add_argument("--workspace", default=os.getcwd(), help="Workspace directory to scan")
    args = parser.parse_args()
    workspace = os.path.abspath(args.workspace)

    wanted = set(OUR_SKILLS) | set(RETIRED_SKILLS)
    entries = []
    for d in USER_SKILL_DIRS:
        entries += scan_dir(os.path.expanduser(d), "user", wanted)
    for d in WORKSPACE_SKILL_DIRS:
        entries += scan_dir(os.path.join(workspace, d), "workspace", wanted)

    findings = []
    by_name = {}
    for item in entries:
        if item["broken"]:
            findings.append({
                "type": "broken-link",
                "severity": "problem",
                "message": f"Broken symlink for '{item['name']}' at {item['path']}.",
                "fix": f"rm '{item['path']}'",
                "paths": [item["path"]],
            })
        elif item["retired"]:
            findings.append({
                "type": "retired",
                "severity": "problem",
                "message": f"Retired skill '{item['name']}' is still installed at {item['path']}.",
                "fix": f"rm -rf '{item['path']}'",
                "paths": [item["path"]],
            })
        else:
            by_name.setdefault(item["name"], []).append(item)

    for name, copies in sorted(by_name.items()):
        if len(copies) > 1:
            paths = [c["path"] for c in copies]
            findings.append({
                "type": "duplicate",
                "severity": "problem",
                "message": f"Skill '{name}' appears in {len(copies)} skill folders; harnesses that scan multiple folders may load it twice.",
                "fix": "Keep one install route and remove the extra copies.",
                "paths": paths,
            })

    ignored = check_gitignore(workspace)
    if ignored is False:
        findings.append({
            "type": "missing-gitignore",
            "severity": "problem",
            "message": "agent-pages/ is not ignored by Git in this repository.",
            "fix": "echo 'agent-pages/' >> ~/.config/git/ignore",
        })

    print(json.dumps({
        "workspace": workspace,
        "installed": {k: [c["path"] for c in v] for k, v in sorted(by_name.items())},
        "findings": findings,
    }, indent=2))


if __name__ == "__main__":
    main()
