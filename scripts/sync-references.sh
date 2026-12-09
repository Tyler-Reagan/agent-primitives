#!/bin/bash
# Syncs root references/<file> into skills/<name>/references/shared/<file> for every skill
# that links to references/shared/<file>.
#   scripts/sync-references.sh          rewrite synced copies and remove stale ones
#   scripts/sync-references.sh --check  change nothing; exit 1 if any copy is missing, stale, or extra
# Edit references/*.md, never skills/*/references/shared/*.md. Needs Python 3.11+.

REPO_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
case ${1:-} in
  ""|--check) ;;
  *) echo "Usage: scripts/sync-references.sh [--check]" >&2; exit 2 ;;
esac
. "$REPO_DIR/scripts/python.sh" || exit 2

exec "$PYTHON" - "$REPO_DIR" "${1:-}" <<'PY'
import os, re, sys

repo, check = sys.argv[1], sys.argv[2] == "--check"
refs_dir = os.path.join(repo, "references")
skills_dir = os.path.join(repo, "skills")
REF_RE = re.compile(r"references/shared/([A-Za-z0-9._-]+\.md)")

problems = []
want = {}  # dest_rel -> source_text

for skill in sorted(os.listdir(skills_dir)):
    skill_md = os.path.join(skills_dir, skill, "SKILL.md")
    if not os.path.isfile(skill_md):
        continue
    text = open(skill_md, encoding="utf-8").read()
    needed = sorted(set(REF_RE.findall(text)))
    for ref in needed:
        src = os.path.join(refs_dir, ref)
        if not os.path.isfile(src):
            problems.append(f"skills/{skill}/SKILL.md references references/shared/{ref}, which is missing from references/")
            continue
        dest_rel = f"skills/{skill}/references/shared/{ref}"
        want[dest_rel] = open(src, encoding="utf-8").read()

    shared_dir = os.path.join(skills_dir, skill, "references", "shared")
    if os.path.isdir(shared_dir):
        for fname in sorted(os.listdir(shared_dir)):
            full = os.path.join(shared_dir, fname)
            if not os.path.isfile(full):
                continue
            rel = f"skills/{skill}/references/shared/{fname}"
            if rel not in want:
                if check:
                    problems.append(f"{rel} is not referenced by skills/{skill}/SKILL.md (run scripts/sync-references.sh)")
                else:
                    os.remove(full)
                    print(f"removed {rel}")
        if not check and not os.listdir(shared_dir):
            os.rmdir(shared_dir)
            refs_parent = os.path.dirname(shared_dir)
            if os.path.isdir(refs_parent) and not os.listdir(refs_parent):
                os.rmdir(refs_parent)

for rel, text in sorted(want.items()):
    dest = os.path.join(repo, rel)
    have = open(dest, encoding="utf-8").read() if os.path.isfile(dest) else None
    if have == text:
        continue
    if check:
        problems.append(f"{rel} is out of date with references/ (run scripts/sync-references.sh)")
    else:
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        open(dest, "w", encoding="utf-8").write(text)
        print(f"wrote {rel}")

for msg in problems:
    print(msg, file=sys.stderr)
sys.exit(1 if problems else 0)
PY
