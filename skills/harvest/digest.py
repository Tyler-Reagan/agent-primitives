#!/usr/bin/env python3
"""Deterministic pre-pass for /harvest.

Does all fetching, filtering, clustering, long-horizon arc tracking, and
trimming so the agent reads a compact, heft-ranked digest instead of raw
history or diffs. Stdlib only, Python 3.9+.

  digest.py mrs     [--since DATE] [--until DATE] [--user NAME] [--desc N] [--lookback 18m] [--no-jira]
  digest.py inspect TARGET [TARGET ...]                      # parallel batch deep-dive (proj!iid or KEY-123)
  digest.py mr      GROUP/PROJECT!IID                        # one MR, deeper; still no diff text
  digest.py jira    KEY                                      # one Jira issue/epic via acli
  digest.py git     [--since DATE] [--root DIR] [--author E] [--lookback 18m] [--no-jira]
  digest.py check   FILE [--redact FILE]                     # leak + blocklist scan before commit
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import datetime as dt
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.parse
from collections import Counter, defaultdict
from pathlib import Path

NOISE = re.compile(
    r"^(chore|ci|build|style|docs?|test|bump|deps?|lint|format|typo|wip|revert|release|version)\b"
    r"|\b(bump|upgrade|update)\b.*\b(deps?|dependenc|version|go\.mod|lockfile|renovate)"
    r"|renovate|dependabot|^merge branch|\btypo\b|fix lint|\bformatting\b",
    re.I,
)
METRIC = re.compile(
    r"(?<![\w.#!/-])("
    r"\d[\d,]*(?:\.\d+)?(?:\s?[a-zA-Z%]{1,5})?\s?(?:→|->|to)\s?\d[\d,]*(?:\.\d+)?\s?[a-zA-Z%]{0,5}"
    r"|\d[\d,]*(?:\.\d+)?\s?(?:%|x\b|×|ms\b|sec\b|s\b|min\b|mins\b|hrs?\b|hours?\b|days?\b|[KMGT]i?B\b|k\b|K\b|M\b)"
    r")",
)
STRIP = [
    re.compile(r"<!--.*?-->", re.S),               # template comments
    re.compile(r"!\[[^\]]*\]\([^)]*\)"),           # images
    re.compile(r"^\s*[-*]\s*\[[ xX]\].*$", re.M),  # checklists
    re.compile(r"^#+\s*(checklist|testing|screenshots?|how to test|reviewers?).*?(?=^#|\Z)", re.I | re.M | re.S),
    re.compile(r"https?://\S+"),
    re.compile(r"```.*?```", re.S),                # code blocks / logs
]
JIRA_KEY_RE = re.compile(r"(?<![A-Za-z0-9_])([A-Z][A-Z0-9]{1,9}-\d+)(?![A-Za-z0-9_])")
JIRA_IGNORE = {
    "UTF", "SHA", "MD", "HTTP", "HTTPS", "TLS", "SSL", "ISO", "RFC", "CVE", "CWE",
    "E2E", "X86", "ARM", "AMD", "AWS", "GCP", "API", "SQL", "CSS", "HTML", "JSON",
    "YAML", "UUID", "IP", "TCP", "UDP", "DNS", "SSH", "CLI", "SDK", "CPU", "GPU",
    "RAM", "SSD", "OS", "PR", "MR", "RC", "WIP", "Q1", "Q2", "Q3", "Q4", "EC2",
    "S3", "K8S", "BASE", "V1", "V2", "V3", "V4", "NODE", "PY", "GO", "UI", "UX",
}
SKIP_DIRS = {
    ".git", "node_modules", ".venv", "venv", "target", "dist", "build",
    "__pycache__", ".next", ".turbo", "vendor", ".cache",
}
DEFAULT_REDACT_FILE = Path.home() / ".config" / "harvest" / "redact.txt"


def sh(args, check=True):
    try:
        r = subprocess.run(args, capture_output=True, text=True)
    except FileNotFoundError as exc:
        if check:
            sys.exit(f"command not found: {args[0]}")
        return ""
    if check and r.returncode != 0:
        sys.exit(f"command failed: {' '.join(args)}\n{r.stderr.strip()[:500]}")
    return r.stdout if r.returncode == 0 else ""


def git_toplevel(cwd=None):
    cmd = ["git", "-C", str(cwd), "rev-parse", "--show-toplevel"] if cwd else ["git", "rev-parse", "--show-toplevel"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode == 0 and r.stdout.strip():
        return Path(r.stdout.strip()).resolve()
    return (Path(cwd) if cwd else Path.cwd()).resolve()


def json_docs(text):
    """glab --paginate / acli may emit several JSON docs back to back."""
    dec, i, out = json.JSONDecoder(), 0, []
    text = (text or "").strip()
    while i < len(text):
        obj, j = dec.raw_decode(text, i)
        out.extend(obj if isinstance(obj, list) else [obj])
        i = j
        while i < len(text) and text[i].isspace():
            i += 1
    return out


def adf_text(val):
    """Extract plain text from either a string or Jira Cloud ADF JSON."""
    if not val:
        return ""
    if isinstance(val, str):
        return val
    parts = []

    def walk(node):
        if isinstance(node, dict):
            ntype = node.get("type")
            if ntype == "text" and isinstance(node.get("text"), str):
                parts.append(node["text"])
            elif ntype in ("hardBreak", "rule"):
                parts.append("\n")
            for child in node.get("content") or []:
                walk(child)
            if ntype in ("paragraph", "heading", "listItem", "blockquote", "codeBlock"):
                parts.append("\n")
        elif isinstance(node, list):
            for item in node:
                walk(item)

    walk(val)
    return "".join(parts)


def clean(desc, limit):
    s = adf_text(desc)
    for p in STRIP:
        s = p.sub(" ", s)
    s = s.replace("->", "→")
    s = re.sub(r"[#*_>`|]+", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    if len(s) <= limit:
        return s
    cut = s[: limit - 1]
    return (cut.rsplit(" ", 1)[0] if " " in cut else cut) + "…"


def metrics(*texts):
    seen = []
    for t in texts:
        for m in METRIC.findall(adf_text(t)):
            m = m.strip()
            if m not in seen:
                seen.append(m)
    return seen[:6]


def jira_keys(*texts):
    seen = []
    for t in texts:
        for key in JIRA_KEY_RE.findall(adf_text(t)):
            prefix = key.split("-", 1)[0]
            if prefix in JIRA_IGNORE:
                continue
            if key not in seen:
                seen.append(key)
    return seen


def parse_date(s):
    if not s or len(s) < 10:
        return None
    try:
        return dt.date.fromisoformat(s[:10])
    except ValueError:
        return None


def days_between(d1, d2):
    a, b = parse_date(d1), parse_date(d2)
    if not a or not b:
        return 0
    return max(0, (b - a).days)


def fmt_span(days):
    if days >= 365:
        return f"{days / 365.25:.1f} yr"
    if days >= 45:
        return f"{days / 30.4375:.1f} mo"
    return f"{days}d"


def fmt_num(n):
    if n >= 10000:
        return f"{n / 1000:.0f}k"
    if n >= 1000:
        return f"{n / 1000:.1f}k"
    return str(n)


def parse_lookback(since_str, spec):
    if not spec or str(spec).strip() in ("0", "none", "off", "false"):
        return None
    m = re.fullmatch(r"(\d+)\s*([dmy])", str(spec).strip().lower())
    if not m:
        sys.exit(f"invalid --lookback '{spec}'; use e.g. 18m, 365d, 1y, or 0")
    n, unit = int(m.group(1)), m.group(2)
    if n <= 0:
        return None
    days = n * {"d": 1, "m": 31, "y": 365}[unit]
    base = parse_date(since_str) or dt.date.today()
    return (base - dt.timedelta(days=days)).isoformat()


def read_frontmatter_until(path):
    try:
        lines = path.read_text(errors="replace").splitlines()
    except OSError:
        return None
    if not lines or lines[0].strip() != "---":
        return None
    for ln in lines[1:30]:
        if ln.strip() == "---":
            break
        m = re.match(r"^\s*until\s*:\s*(\d{4}-\d{2}-\d{2})\b", ln)
        if m:
            return m.group(1)
    return None


def default_since(arg):
    if arg:
        return arg
    root = git_toplevel()
    harvests = root / "harvests"
    dates = []
    if harvests.is_dir():
        for f in sorted(harvests.glob("[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*.md")):
            dates.append(read_frontmatter_until(f) or f.name[:10])
    if dates:
        return max(dates)
    sys.exit("no previous harvest found in harvests/; pass --since YYYY-MM-DD")


def mr_heft(m):
    """Composite effort score emphasizing commits, files, lines, and duration over comments."""
    lines = m["add"] + m["rem"]
    return (
        m["commits"] * 6
        + m["files"] * 4
        + min(lines, 4000) * 0.05
        + min(m["open_days"], 90) * 0.5
        + m["notes"] * 2
    )


def should_rescue_noise(m, shared_keys):
    """Keep noise-prefixed MRs (ci:/build:/chore:/test:/docs:) if heft or ticket context shows real work."""
    if any(k in shared_keys for k in m["jira_keys"]):
        return True
    if m["commits"] >= 5 or m["files"] >= 8 or (m["add"] + m["rem"]) >= 250:
        return True
    if m["notes"] >= 3 or m["open_days"] >= 7:
        return True
    if metrics(m["title"], m.get("description")):
        return True
    if len(clean(m.get("description"), 260)) >= 200:
        return True
    return False


def fmt_heft(m):
    parts = []
    if m["commits"]:
        parts.append(f"{m['commits']}c")
    if m["files"] or m["add"] or m["rem"]:
        parts.append(f"{m['files']}f +{fmt_num(m['add'])}/-{fmt_num(m['rem'])}")
    if m["open_days"] >= 5:
        parts.append(f"open {fmt_span(m['open_days'])}")
    if m["notes"]:
        parts.append(f"{m['notes']}n")
    return f" ({', '.join(parts)})" if parts else ""


# ---------------------------------------------------------------------------
# GitLab fetching (GraphQL primary, REST fallback)
# ---------------------------------------------------------------------------

def gql_mrs_query(meta_only=False):
    extra = "" if meta_only else "\n        description\n        labels { nodes { title } }"
    return f"""
query($user: String!, $after: Time, $cursor: String) {{
  user(username: $user) {{
    authoredMergeRequests(state: merged, mergedAfter: $after, first: 100, after: $cursor) {{
      pageInfo {{ hasNextPage endCursor }}
      nodes {{
        iid
        title{extra}
        createdAt
        mergedAt
        sourceBranch
        commitCount
        userNotesCount
        diffStatsSummary {{ additions deletions fileCount }}
        project {{ fullPath }}
        milestone {{ title }}
      }}
    }}
  }}
}}
"""


def normalize_gql_mr(node):
    ds = node.get("diffStatsSummary") or {}
    proj = (node.get("project") or {}).get("fullPath") or ""
    labels = [x.get("title") for x in ((node.get("labels") or {}).get("nodes") or []) if x.get("title")]
    milestone = (node.get("milestone") or {}).get("title") or ""
    title = node.get("title") or ""
    branch = node.get("sourceBranch") or ""
    desc = node.get("description") or ""
    created = (node.get("createdAt") or "")[:10]
    merged = (node.get("mergedAt") or "")[:10]
    return {
        "iid": str(node.get("iid") or ""),
        "proj": proj,
        "title": title,
        "description": desc,
        "branch": branch,
        "created": created,
        "merged": merged,
        "open_days": days_between(created, merged),
        "commits": int(node.get("commitCount") or 0),
        "files": int(ds.get("fileCount") or 0),
        "add": int(ds.get("additions") or 0),
        "rem": int(ds.get("deletions") or 0),
        "notes": int(node.get("userNotesCount") or 0),
        "labels": labels,
        "milestone": milestone,
        "jira_keys": jira_keys(title, branch, desc),
    }


def normalize_rest_mr(m):
    full = (m.get("references") or {}).get("full") or f"{m.get('project_id', '')}!{m.get('iid', '')}"
    proj, iid = full.rsplit("!", 1) if "!" in full else (full, str(m.get("iid") or ""))
    title = m.get("title") or ""
    branch = m.get("source_branch") or ""
    desc = m.get("description") or ""
    created = (m.get("created_at") or "")[:10]
    merged = (m.get("merged_at") or "")[:10]
    ms = (m.get("milestone") or {}).get("title") if isinstance(m.get("milestone"), dict) else ""
    return {
        "iid": iid,
        "proj": proj,
        "title": title,
        "description": desc,
        "branch": branch,
        "created": created,
        "merged": merged,
        "open_days": days_between(created, merged),
        "commits": 0,
        "files": 0,
        "add": 0,
        "rem": 0,
        "notes": int(m.get("user_notes_count") or 0),
        "labels": list(m.get("labels") or []),
        "milestone": ms or "",
        "jira_keys": jira_keys(title, branch, desc),
    }


def fetch_gitlab_mrs_gql(user, after_date, meta_only=False, max_pages=15):
    query = gql_mrs_query(meta_only)
    cursor, out = None, []
    for _ in range(max_pages):
        cmd = [
            "glab", "api", "graphql",
            "-f", f"query={query}",
            "-f", f"user={user}",
            "-f", f"after={after_date}T00:00:00Z",
        ]
        if cursor:
            cmd.extend(["-f", f"cursor={cursor}"])
        raw = sh(cmd, check=False)
        if not raw.strip():
            return None
        try:
            doc = json.loads(raw)
        except json.JSONDecodeError:
            return None
        if doc.get("errors"):
            return None
        conn = ((doc.get("data") or {}).get("user") or {}).get("authoredMergeRequests")
        if conn is None:
            return None
        for node in conn.get("nodes") or []:
            out.append(normalize_gql_mr(node))
        pi = conn.get("pageInfo") or {}
        if not pi.get("hasNextPage") or not pi.get("endCursor"):
            break
        cursor = pi["endCursor"]
    return out


def fetch_gitlab_mrs_rest(user, after_date):
    q = urllib.parse.urlencode({
        "scope": "all", "state": "merged", "author_username": user,
        "updated_after": f"{after_date}T00:00:00Z", "per_page": 100,
    })
    raw = sh(["glab", "api", "--paginate", f"merge_requests?{q}"])
    return [
        normalize_rest_mr(m)
        for m in json_docs(raw)
        if (m.get("merged_at") or "")[:10] >= after_date
    ]


def fetch_gitlab_mrs(user, after_date, meta_only=False):
    gql = fetch_gitlab_mrs_gql(user, after_date, meta_only=meta_only)
    if gql is not None:
        return [m for m in gql if m["merged"] >= after_date], "graphql"
    return fetch_gitlab_mrs_rest(user, after_date), "rest"


# ---------------------------------------------------------------------------
# Jira enrichment via acli (optional, automatic when installed & authed)
# ---------------------------------------------------------------------------

def acli_search(jql, fields):
    if not shutil.which("acli"):
        return None
    try:
        r = subprocess.run(
            ["acli", "jira", "workitem", "search", "--jql", jql, "--fields", fields, "--paginate", "--json"],
            capture_output=True,
            text=True,
        )
    except FileNotFoundError:
        return None
    if r.returncode != 0:
        err = (r.stderr or r.stdout or "").strip().splitlines()
        if err:
            print(f"warn: acli search failed: {err[0][:200]}", file=sys.stderr)
        return None
    if not r.stdout.strip():
        return []
    try:
        docs = json_docs(r.stdout)
    except json.JSONDecodeError:
        return None
    issues = []
    for d in docs:
        if isinstance(d, dict) and isinstance(d.get("issues"), list):
            issues.extend(d["issues"])
        elif isinstance(d, dict) and d.get("key"):
            issues.append(d)
    return issues


def acli_view(key, fields):
    raw = sh(
        ["acli", "jira", "workitem", "view", key, "--fields", fields, "--json"],
        check=False,
    )
    if not raw.strip():
        return None
    try:
        doc = json.loads(raw)
    except json.JSONDecodeError:
        return None
    return doc if isinstance(doc, dict) and doc.get("key") else None


def parse_jira_issue(raw):
    f = raw.get("fields") or {}
    parent = f.get("parent") or {}
    pf = parent.get("fields") or {}
    itype = (f.get("issuetype") or {}).get("name") if isinstance(f.get("issuetype"), dict) else str(f.get("issuetype") or "")
    status = (f.get("status") or {}).get("name") if isinstance(f.get("status"), dict) else str(f.get("status") or "")
    p_type = (pf.get("issuetype") or {}).get("name") if isinstance(pf.get("issuetype"), dict) else ""
    created = (f.get("created") or "")[:10]
    resolved = (f.get("resolutiondate") or "")[:10]
    end = resolved or dt.date.today().isoformat()
    return {
        "key": raw.get("key") or "",
        "summary": f.get("summary") or "",
        "type": itype,
        "status": status,
        "created": created,
        "resolved": resolved,
        "age_days": days_between(created, end),
        "labels": list(f.get("labels") or []),
        "parent_key": parent.get("key") or "",
        "parent_summary": pf.get("summary") or "",
        "parent_type": p_type,
        "description": adf_text(f.get("description")),
    }


def enrich_jira(keys, since_date, enabled=True, until_date=None):
    """Fetch issue details, parent Epics, Epic children, and no-MR resolved tickets via acli."""
    empty = {"ok": False, "issues": {}, "epics": {}, "epic_children": {}, "resolved_extra": []}
    if not enabled or not shutil.which("acli"):
        return empty
    # acli workitem search rejects parent/created/resolutiondate, so use view for per-key details
    view_fields = "summary,issuetype,status,parent,created,resolutiondate,labels"
    search_fields = "summary,issuetype,status,labels"
    issues = {}
    uniq = sorted(set(keys))
    if uniq:
        with ThreadPoolExecutor(max_workers=min(6, len(uniq))) as ex:
            results = list(ex.map(lambda k: acli_view(k, view_fields), uniq))
        for raw in results:
            if raw:
                parsed = parse_jira_issue(raw)
                if parsed["key"]:
                    issues[parsed["key"]] = parsed

    any_ok = bool(issues)

    # Fetch non-epic parents (e.g. Story parents of Sub-tasks) so we have titles and can roll up 2 hops to their Epic
    parent_keys = sorted({
        iss["parent_key"]
        for iss in issues.values()
        if iss["parent_key"] and iss["parent_type"].lower() != "epic" and iss["parent_key"] not in issues
    })
    if parent_keys:
        with ThreadPoolExecutor(max_workers=min(6, len(parent_keys))) as ex:
            for raw in ex.map(lambda k: acli_view(k, view_fields), parent_keys):
                if raw:
                    parsed = parse_jira_issue(raw)
                    if parsed["key"]:
                        issues[parsed["key"]] = parsed

    # Collect parent Epics (only when parent is actually an Epic, not a Story)
    epic_keys = set()
    for iss in issues.values():
        if iss["type"].lower() == "epic":
            epic_keys.add(iss["key"])
        elif iss["parent_key"] and iss["parent_type"].lower() == "epic":
            epic_keys.add(iss["parent_key"])

    epics = {ek: issues[ek] for ek in epic_keys if ek in issues}
    missing_epics = sorted(ek for ek in epic_keys if ek not in epics)
    epic_children = defaultdict(list)
    resolved_extra = []

    with ThreadPoolExecutor(max_workers=6) as ex:
        fut_epics = [ex.submit(acli_view, ek, view_fields) for ek in missing_epics]
        fut_kids = [
            (ek, ex.submit(acli_search, f"parent = {ek}", "issuetype,status"))
            for ek in sorted(epic_keys)
        ]
        extra_jql = f'assignee = currentUser() AND resolved >= "{since_date}"'
        if until_date:
            extra_jql += f' AND resolved <= "{until_date}"'
        extra_jql += " ORDER BY resolved DESC"
        fut_extra = ex.submit(acli_search, extra_jql, search_fields) if since_date else None
        for fut in fut_epics:
            raw = fut.result()
            if raw:
                parsed = parse_jira_issue(raw)
                if parsed["key"]:
                    epics[parsed["key"]] = parsed
                    any_ok = True
        for ek, fut in fut_kids:
            res = fut.result()
            if res is not None:
                any_ok = True
                for raw in res:
                    parsed = parse_jira_issue(raw)
                    if parsed["key"]:
                        parsed["parent_key"] = ek
                        epic_children[ek].append(parsed)
        if fut_extra is not None:
            res = fut_extra.result()
            if res is not None:
                any_ok = True
                for raw in res:
                    parsed = parse_jira_issue(raw)
                    if parsed["key"]:
                        resolved_extra.append(parsed)

    return {
        "ok": any_ok,
        "issues": issues,
        "epics": epics,
        "epic_children": dict(epic_children),
        "resolved_extra": resolved_extra,
    }


# ---------------------------------------------------------------------------
# Clustering & Arc Computation (shared by mrs and git)
# ---------------------------------------------------------------------------

def epic_for_issue(iss, issues):
    if iss["type"].lower() == "epic":
        return iss["key"]
    if iss["parent_key"]:
        if iss["parent_type"].lower() == "epic":
            return iss["parent_key"]
        parent = issues.get(iss["parent_key"])
        if parent and parent["parent_key"] and parent["parent_type"].lower() == "epic":
            return parent["parent_key"]
    return ""


def cluster_id_for(item, jira_info):
    """Map an item to its parent/grandparent Epic (if known), else parent/primary Jira key, else milestone."""
    issues = jira_info["issues"]
    # Prefer Epic (1 or 2 hops) if any key on the item belongs to one
    for k in item["jira_keys"]:
        iss = issues.get(k)
        if iss:
            ek = epic_for_issue(iss, issues)
            if ek:
                return ("epic", ek)
    for k in item["jira_keys"]:
        iss = issues.get(k)
        if iss and iss["parent_key"]:
            return ("jira", iss["parent_key"])
    if item["jira_keys"]:
        return ("jira", item["jira_keys"][0])
    if item.get("milestone"):
        return ("milestone", item["milestone"])
    return None


def summarize_group(items):
    commits = sum(x["commits"] for x in items)
    files = sum(x["files"] for x in items)
    add = sum(x["add"] for x in items)
    rem = sum(x["rem"] for x in items)
    repos = sorted({x["proj"] for x in items if x.get("proj")})
    dates = sorted(x["merged"] for x in items if x.get("merged"))
    span = days_between(dates[0], dates[-1]) if len(dates) >= 2 else 0
    heft = sum(mr_heft(x) for x in items)
    return {
        "count": len(items),
        "commits": commits,
        "files": files,
        "add": add,
        "rem": rem,
        "repos": repos,
        "first": dates[0] if dates else "",
        "last": dates[-1] if dates else "",
        "span": span,
        "heft": heft,
    }


def build_lookback_index(prior_items, jira_info):
    """Index lookback items by epic, jira key, milestone, and repo-quarter."""
    by_epic = defaultdict(list)
    by_key = defaultdict(list)
    by_ms = defaultdict(list)
    repo_quarters = defaultdict(set)
    repo_counts = Counter()

    # Map every known epic and child key -> parent epic
    key_to_epic = {ek: ek for ek in jira_info.get("epics", {})}
    for ek, kids in jira_info["epic_children"].items():
        key_to_epic[ek] = ek
        for kid in kids:
            key_to_epic[kid["key"]] = ek
    for k, iss in jira_info["issues"].items():
        ek = epic_for_issue(iss, jira_info["issues"])
        if ek:
            key_to_epic[k] = ek

    for item in prior_items:
        p = item.get("proj")
        if p:
            repo_counts[p] += 1
            d = parse_date(item.get("merged"))
            if d:
                repo_quarters[p].add((d.year, (d.month - 1) // 3 + 1))
        seen_epics = set()
        for k in item["jira_keys"]:
            by_key[k].append(item)
            ek = key_to_epic.get(k)
            if ek and ek not in seen_epics:
                by_epic[ek].append(item)
                seen_epics.add(ek)
        if item.get("milestone"):
            by_ms[item["milestone"]].append(item)
    return by_epic, by_key, by_ms, repo_counts, repo_quarters


def format_mr_line(m, desc_limit, include_proj=False):
    prefix = f"{m['proj']}!{m['iid']}" if include_proj else f"!{m['iid']}"
    jk = f" [{','.join(m['jira_keys'][:2])}]" if m["jira_keys"] else ""
    labels = f" ({','.join(m['labels'][:3])})" if m.get("labels") else ""
    heft = fmt_heft(m)
    d = clean(m.get("description"), desc_limit)
    mt = metrics(m["title"], m.get("description"))
    line = f"{prefix} {m['merged']}{jk} {m['title']}{labels}{heft}"
    if d:
        line += f" | {d}"
    if mt:
        line += f" | metrics?: {', '.join(mt)}"
    return line


def render_digest(window_items, prior_items, noise_counts, jira_info, header, desc_limit, since_date, unit="MRs"):
    print(header)
    by_epic, by_key, by_ms, repo_counts, repo_quarters = build_lookback_index(prior_items, jira_info)
    all_repo_counts = Counter(repo_counts)
    all_repo_quarters = defaultdict(set, {p: set(qs) for p, qs in repo_quarters.items()})
    for m in window_items:
        p = m.get("proj")
        if p:
            all_repo_counts[p] += 1
            d = parse_date(m.get("merged"))
            if d:
                all_repo_quarters[p].add((d.year, (d.month - 1) // 3 + 1))

    # Group window items into clusters
    clusters = defaultdict(list)
    unclustered = []
    for m in window_items:
        cid = cluster_id_for(m, jira_info)
        if cid:
            clusters[cid].append(m)
        else:
            unclustered.append(m)

    # Split clusters into "major" (multi-MR, Epic, has prior arc, or high heft) vs small single-MR
    major_clusters = []
    minor_items = []
    for cid, items in clusters.items():
        kind, key = cid
        prior = by_epic.get(key, []) if kind == "epic" else (by_key.get(key, []) if kind == "jira" else by_ms.get(key, []))
        stats = summarize_group(items)
        all_stats = summarize_group(prior + items) if prior else None
        is_major = (
            kind == "epic"
            or len(items) >= 2
            or bool(prior)
            or stats["heft"] >= 50
            or stats["commits"] >= 5
            or stats["files"] >= 8
        )
        if is_major:
            rank = stats["heft"] + (len(prior) * 15) + (30 if kind == "epic" else 0)
            major_clusters.append((rank, cid, items, stats, prior, all_stats))
        else:
            minor_items.extend(items)

    # Separate standalone high-heft unclustered items from smaller ones
    standalone_major = []
    for m in unclustered:
        if mr_heft(m) >= 50 or m["commits"] >= 5 or m["files"] >= 8 or m["open_days"] >= 14:
            standalone_major.append(m)
        else:
            minor_items.append(m)

    major_clusters.sort(key=lambda x: -x[0])
    standalone_major.sort(key=lambda m: -mr_heft(m))

    if major_clusters or standalone_major:
        print("\n## Major efforts & long-horizon arcs (ranked by heft)")

    for _, (kind, key), items, stats, prior, all_stats in major_clusters:
        if kind == "epic":
            ep = jira_info["epics"].get(key) or {}
            title = ep.get("summary") or (jira_info["issues"].get(items[0]["jira_keys"][0], {}).get("parent_summary") if items[0]["jira_keys"] else "")
            kids = jira_info["epic_children"].get(key) or []
            done_kids = sum(1 for k in kids if k["status"].lower() in ("done", "closed", "resolved"))
            my_keys = {k for m in prior + items for k in m["jira_keys"]}
            ep_meta = []
            if ep.get("age_days"):
                ep_meta.append(f"epic {fmt_span(ep['age_days'])}, {ep.get('status', '')}".strip(", "))
            if kids:
                ep_meta.append(f"{len(kids)} issues ({done_kids} done), your MRs on {len(my_keys & {k['key'] for k in kids}) or len(my_keys)}")
            suffix = f" ({' · '.join(ep_meta)})" if ep_meta else ""
            print(f"\n### [EPIC {key}] {title or key}{suffix}")
        elif kind == "jira":
            iss = jira_info["issues"].get(key) or {}
            t_meta = [x for x in (iss.get("type"), fmt_span(iss["age_days"]) if iss.get("age_days") else "", iss.get("status")) if x]
            suffix = f" ({', '.join(t_meta)})" if t_meta else ""
            title = f" {iss['summary']}" if iss.get("summary") else ""
            print(f"\n### [{key}]{title}{suffix}")
        else:
            print(f"\n### [Milestone: {key}]")

        span_str = f" · {stats['first']} → {stats['last']} ({fmt_span(stats['span'])})" if stats["span"] >= 3 else ""
        repo_str = f" · {len(stats['repos'])} repos ({', '.join(stats['repos'][:4])})" if stats["repos"] else ""
        print(
            f"- Window: {stats['count']} {unit} · {stats['commits']}c · {stats['files']}f "
            f"+{fmt_num(stats['add'])}/-{fmt_num(stats['rem'])}{repo_str}{span_str}"
        )
        if all_stats and prior:
            print(
                f"- Arc (lookback): {all_stats['count']} {unit} total · {all_stats['commits']}c · "
                f"{all_stats['files']}f +{fmt_num(all_stats['add'])}/-{fmt_num(all_stats['rem'])} · "
                f"{len(all_stats['repos'])} repos · {all_stats['first']} → {all_stats['last']} ({fmt_span(all_stats['span'])})"
            )
        # Ticket summaries when multiple Jira keys live inside an Epic cluster
        if kind == "epic" and jira_info["issues"]:
            seen_t = []
            for m in items:
                for k in m["jira_keys"]:
                    if k != key and k not in seen_t and k in jira_info["issues"]:
                        seen_t.append(k)
            if seen_t:
                t_parts = []
                for k in seen_t[:8]:
                    iss = jira_info["issues"][k]
                    age = f", {fmt_span(iss['age_days'])}" if iss.get("age_days") else ""
                    t_parts.append(f"{k} ({iss.get('type') or 'Issue'}{age}: {clean(iss.get('summary'), 60)})")
                print(f"- Tickets: {'; '.join(t_parts)}")
        for m in sorted(items, key=lambda x: x["merged"]):
            print("  - " + format_mr_line(m, desc_limit, include_proj=True))

    if standalone_major:
        print(f"\n### Standalone high-heft {unit} (no shared ticket/epic)")
        for m in standalone_major:
            print("- " + format_mr_line(m, desc_limit, include_proj=True))

    if minor_items:
        print(f"\n## Remaining {unit} by project")
        by_proj = defaultdict(list)
        for m in minor_items:
            by_proj[m["proj"]].append(m)
        for proj, items in sorted(by_proj.items(), key=lambda kv: -len(kv[1])):
            tenure = ""
            if repo_counts[proj]:
                qs = len(all_repo_quarters[proj])
                tenure = f" | lookback: {all_repo_counts[proj]} {unit} across {qs}q"
            print(f"\n### {proj} ({len(items)} kept, {noise_counts[proj]} noise{tenure})")
            for m in sorted(items, key=lambda x: x["merged"]):
                print("- " + format_mr_line(m, desc_limit, include_proj=False))

    # Non-MR resolved Jira items (spikes, RFCs, incidents, Epic coordination)
    if jira_info["ok"] and jira_info["resolved_extra"]:
        seen_mr_keys = {k for m in window_items for k in m["jira_keys"]}
        extras = [iss for iss in jira_info["resolved_extra"] if iss["key"] not in seen_mr_keys]
        if extras:
            print(f"\n## Resolved Jira items without MRs (since {since_date})")
            for iss in extras[:25]:
                meta = [x for x in (iss["type"], fmt_span(iss["age_days"]) if iss["age_days"] else "") if x]
                if iss["parent_key"]:
                    meta.append(f"Epic {iss['parent_key']}")
                res_str = f" (resolved {iss['resolved']})" if iss["resolved"] else ""
                print(f"- {iss['key']} [{', '.join(meta)}] {iss['summary']}{res_str}")


# ---------------------------------------------------------------------------
# Subcommands
# ---------------------------------------------------------------------------

def filter_noise(raw_items):
    # Count Jira key frequency before noise filtering so noise items linked to active tickets are rescued
    key_freq = Counter(k for m in raw_items for k in m["jira_keys"])
    shared_keys = {k for k, c in key_freq.items() if c >= 2}
    kept, noise_counts, rescued = [], Counter(), 0
    for m in sorted(raw_items, key=lambda x: x["merged"]):
        if NOISE.search(m["title"]):
            if should_rescue_noise(m, shared_keys):
                rescued += 1
                kept.append(m)
            else:
                noise_counts[m["proj"]] += 1
            continue
        kept.append(m)
    return kept, noise_counts, rescued


def fmt_jira_note(jira_info, disabled):
    if jira_info["ok"]:
        return f"jira: acli ({len(jira_info['issues'])} keys, {len(jira_info['epics'])} epics)"
    return "jira: disabled" if disabled else "jira: unavailable"


def cmd_mrs(a):
    since = default_since(a.since)
    until = a.until
    user = a.user or json.loads(sh(["glab", "api", "user"]))["username"]
    raw_window, api_mode = fetch_gitlab_mrs(user, since, meta_only=False)
    if until:
        raw_window = [m for m in raw_window if m["merged"] <= until]
    kept, noise_counts, rescued = filter_noise(raw_window)

    # Run metadata-only lookback and acli Jira enrichment concurrently
    lookback_since = parse_lookback(since, a.lookback)
    window_keys = [k for m in kept for k in m["jira_keys"]]
    prior_items = []
    with ThreadPoolExecutor(max_workers=2) as ex:
        fut_lb = ex.submit(fetch_gitlab_mrs, user, lookback_since, True) if lookback_since else None
        fut_jira = ex.submit(enrich_jira, window_keys, since, not a.no_jira, until_date=until)
        if fut_lb is not None:
            lb_raw, _ = fut_lb.result()
            seen_ids = {(m["proj"], m["iid"]) for m in raw_window}
            prior_items = [m for m in lb_raw if m["merged"] < since and (m["proj"], m["iid"]) not in seen_ids]
        jira_info = fut_jira.result()

    jira_note = fmt_jira_note(jira_info, a.no_jira)
    lb_note = f"lookback: {a.lookback} ({len(prior_items)} prior MRs)" if lookback_since else "lookback: off"
    rescued_note = f" ({rescued} rescued by heft/ticket)" if rescued else ""
    range_note = f"since {since}" + (f" until {until}" if until else "")
    header = (
        f"# MRs by {user} merged {range_note} [{api_mode}]: "
        f"{len(raw_window)} total, {sum(noise_counts.values())} noise skipped{rescued_note} | {lb_note} | {jira_note}"
    )
    render_digest(kept, prior_items, noise_counts, jira_info, header, a.desc, since)


def format_mr_detail(ref):
    proj, iid = ref.rsplit("!", 1)
    base = f"projects/{urllib.parse.quote(proj, safe='')}/merge_requests/{iid}"
    with ThreadPoolExecutor(max_workers=3) as ex:
        fut_m = ex.submit(sh, ["glab", "api", base], True)
        fut_d = ex.submit(sh, ["glab", "api", "--paginate", f"{base}/diffs?per_page=100"], False)
        fut_c = ex.submit(sh, ["glab", "api", f"{base}/commits?per_page=100"], False)
        m = json.loads(fut_m.result())
        diffs = json_docs(fut_d.result() or "[]")
        commits = json_docs(fut_c.result() or "[]")
    add = rem = 0
    dirs = Counter()
    for f in diffs:
        for ln in (f.get("diff") or "").splitlines():
            if ln.startswith("+") and not ln.startswith("+++"):
                add += 1
            elif ln.startswith("-") and not ln.startswith("---"):
                rem += 1
        parts = (f.get("new_path") or "").split("/")
        dirs["/".join(parts[:2]) if len(parts) > 2 else parts[0]] += 1

    created = (m.get("created_at") or "")[:10]
    merged = (m.get("merged_at") or "")[:10]
    open_d = days_between(created, merged)
    notes_count = m.get("user_notes_count", 0)
    reviewers = len(m.get("reviewers") or [])
    milestone = (m.get("milestone") or {}).get("title") if isinstance(m.get("milestone"), dict) else ""
    jkeys = jira_keys(m.get("title"), m.get("source_branch"), m.get("description"))

    lines = [
        f"{ref} merged {merged} (created {created}, open {fmt_span(open_d)}) | {m['title']}",
        f"size: {len(commits)} commits, {len(diffs)} files, +{add}/-{rem} | notes: {notes_count} | reviewers: {reviewers}",
    ]
    if jkeys or milestone:
        meta = []
        if jkeys:
            meta.append("jira: " + ", ".join(jkeys[:4]))
        if milestone:
            meta.append("milestone: " + milestone)
        lines.append(" | ".join(meta))
    lines.append("areas: " + (", ".join(f"{d}({n})" for d, n in dirs.most_common(8)) or "(none)"))
    mt = metrics(m["title"], m.get("description"))
    if mt:
        lines.append("metrics?: " + ", ".join(mt))
    lines.append("description: " + (clean(m.get("description"), 2000) or "(none)"))

    # Author's own non-system notes often hold benchmarks & trade-off rationales
    author_user = (m.get("author") or {}).get("username")
    if notes_count and author_user:
        raw_notes = json_docs(sh(["glab", "api", f"{base}/notes?per_page=50"], check=False) or "[]")
        own_notes = [
            clean(n.get("body"), 220)
            for n in raw_notes
            if not n.get("system") and (n.get("author") or {}).get("username") == author_user and n.get("body")
        ]
        own_notes = [x for x in own_notes if len(x) >= 25][:4]
        if own_notes:
            lines.append("author notes: " + " // ".join(own_notes)[:700])
    return "\n".join(lines)


def cmd_mr(a):
    print(format_mr_detail(a.ref))


def format_jira_detail(key):
    if not shutil.which("acli"):
        raise RuntimeError("acli not found on PATH")
    raw = sh(
        [
            "acli", "jira", "workitem", "view", key,
            "--fields", "summary,description,issuetype,status,parent,created,resolutiondate,labels,comment",
            "--json",
        ]
    )
    doc = json.loads(raw)
    iss = parse_jira_issue(doc)
    end = iss["resolved"] or "open"
    lines = [
        f"{iss['key']} [{iss['type']} · {iss['status']}] {iss['created']} → {end} ({fmt_span(iss['age_days'])}) | {iss['summary']}"
    ]
    if iss["parent_key"]:
        lines.append(f"parent: {iss['parent_key']} ({iss['parent_type']}: {iss['parent_summary']})")
    if iss["labels"]:
        lines.append("labels: " + ", ".join(iss["labels"][:8]))
    mt = metrics(iss["summary"], iss["description"])
    if mt:
        lines.append("metrics?: " + ", ".join(mt))
    lines.append("description: " + (clean(iss["description"], 2000) or "(none)"))

    comments = (((doc.get("fields") or {}).get("comment") or {}).get("comments") or [])
    cleaned = [clean(c.get("body"), 220) for c in comments if c.get("body")]
    cleaned = [c for c in cleaned if len(c) >= 25][-4:]
    if cleaned:
        lines.append("recent notes: " + " // ".join(cleaned)[:700])
    return "\n".join(lines)


def cmd_jira(a):
    try:
        print(format_jira_detail(a.key))
    except RuntimeError as exc:
        sys.exit(str(exc))


def inspect_one(target):
    try:
        if "!" in target:
            return target, format_mr_detail(target)
        if JIRA_KEY_RE.fullmatch(target):
            return target, format_jira_detail(target)
        return target, f"error: unrecognized target '{target}' (expected group/proj!iid or KEY-123)"
    except SystemExit as exc:
        return target, f"error: {exc}"
    except Exception as exc:
        return target, f"error: {exc}"


def cmd_inspect(a):
    targets = list(dict.fromkeys(a.targets))
    with ThreadPoolExecutor(max_workers=min(a.workers, max(1, len(targets)))) as ex:
        results = list(ex.map(inspect_one, targets))
    for i, (target, body) in enumerate(results):
        if i:
            print()
        print(f"=== {target} ===")
        print(body)


def find_git_repos(root, max_depth=4):
    repos = []
    root = root.resolve()
    for dirpath, dirnames, _ in os.walk(root):
        rel_depth = len(Path(dirpath).relative_to(root).parts)
        if ".git" in dirnames:
            repos.append(Path(dirpath))
            dirnames[:] = []
            continue
        if rel_depth >= max_depth:
            dirnames[:] = []
            continue
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS and not d.startswith(".")]
    return sorted(repos)


def default_git_ref(repo):
    for ref in ("origin/main", "origin/master", "main", "master"):
        r = subprocess.run(["git", "-C", str(repo), "rev-parse", "--verify", "--quiet", ref], capture_output=True)
        if r.returncode == 0:
            return ref
    return "HEAD"


def parse_git_log(repo, rel_name, ref, since_date, author, until_date=None):
    since_arg = f"{since_date} 00:00:00" if len(since_date) == 10 else since_date
    cmd = [
        "git", "-C", str(repo), "log", ref,
        f"--since={since_arg}", f"--author={author}", "--no-merges",
        "--date=short", "--pretty=@%h\t%ad\t%s", "--shortstat",
    ]
    if until_date:
        until_arg = f"{until_date} 00:00:00" if len(until_date) == 10 else until_date
        cmd.append(f"--before={until_arg}")
    out = sh(cmd, check=False)
    items, cur = [], None
    for ln in out.splitlines():
        if ln.startswith("@"):
            if cur:
                items.append(cur)
            parts = ln[1:].split("\t", 2)
            if len(parts) < 3:
                cur = None
                continue
            sha, date_s, subj = parts
            cur = {
                "iid": sha,
                "proj": rel_name,
                "title": subj,
                "description": "",
                "branch": "",
                "created": date_s,
                "merged": date_s,
                "open_days": 0,
                "commits": 1,
                "files": 0,
                "add": 0,
                "rem": 0,
                "notes": 0,
                "labels": [],
                "milestone": "",
                "jira_keys": jira_keys(subj),
            }
        elif cur and "changed" in ln:
            f, i, d = (re.search(rf"(\d+) {k}", ln) for k in ("file", "insertion", "deletion"))
            cur["files"] = int(f.group(1)) if f else 0
            cur["add"] = int(i.group(1)) if i else 0
            cur["rem"] = int(d.group(1)) if d else 0
            items.append(cur)
            cur = None
    if cur:
        items.append(cur)
    return items


def cmd_git(a):
    since = default_since(a.since)
    root = Path(os.path.expanduser(a.root))
    repos = find_git_repos(root)
    lookback_since = parse_lookback(since, a.lookback)

    raw_window, prior_items = [], []
    for repo in repos:
        author = a.author or sh(["git", "-C", str(repo), "config", "user.email"], check=False).strip()
        if not author:
            continue
        rel = str(repo.relative_to(root.resolve()))
        ref = default_git_ref(repo)
        raw_window.extend(parse_git_log(repo, rel, ref, since, author))
        if lookback_since:
            prior_items.extend(parse_git_log(repo, rel, ref, lookback_since, author, until_date=since))

    seen_ids = {(m["proj"], m["iid"]) for m in raw_window}
    prior_items = [m for m in prior_items if (m["proj"], m["iid"]) not in seen_ids]
    kept, noise_counts, rescued = filter_noise(raw_window)

    window_keys = [k for m in kept for k in m["jira_keys"]]
    jira_info = enrich_jira(window_keys, since, enabled=not a.no_jira)
    jira_note = fmt_jira_note(jira_info, a.no_jira)
    lb_note = f"lookback: {a.lookback} ({len(prior_items)} prior commits)" if lookback_since else "lookback: off"
    rescued_note = f" ({rescued} rescued by heft/ticket)" if rescued else ""
    header = (
        f"# Local git commits since {since} across {len(repos)} repos: "
        f"{len(raw_window)} total, {sum(noise_counts.values())} noise skipped{rescued_note} | {lb_note} | {jira_note}"
    )
    render_digest(kept, prior_items, noise_counts, jira_info, header, 240, since, unit="commits")


LEAKS = {
    "aws account id": r"(?<!\d)\d{12}(?!\d)",
    "arn": r"arn:aws[\w-]*:",
    "cloud uri": r"\b(?:s3|gs|az|abfs)://\S+",
    "aws key": r"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b",
    "token": r"\b(?:glpat-|ghp_|gho_|ghs_|github_pat_|xox[bap]-|sk-|ATATT)[\w-]{10,}",
    "jwt": r"\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b",
    "private key": r"BEGIN [A-Z ]*PRIVATE KEY",
    "ssh git url": r"\bgit@[\w.-]+:[\w./-]+",
    "ip address": r"\b\d{1,3}(?:\.\d{1,3}){3}\b",
    "uuid": r"\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b",
    "url": r"https?://\S+",
    "email": r"[\w.+-]+@[\w-]+\.[\w.]+",
    "at-handle": r"(?<![\w.])@[a-zA-Z0-9_.-]{2,}\b",
    "internal host": r"\b[\w-]+\.(?:internal|local|corp|svc|cluster\.local|lan|intranet|private)\b",
}


def load_blocklist(extra_path=None, target_file=None):
    candidates = []
    if target_file:
        candidates.append(git_toplevel(Path(target_file).resolve().parent) / ".harvest-redact.txt")
    candidates.append(git_toplevel() / ".harvest-redact.txt")
    candidates.append(DEFAULT_REDACT_FILE)
    paths = []
    for p in candidates:
        if p.is_file() and p not in paths:
            paths.append(p)
    if extra_path:
        ep = Path(os.path.expanduser(extra_path))
        if not ep.is_file():
            sys.exit(f"redact file not found: {ep}")
        if ep not in paths:
            paths.append(ep)

    rules = []
    for p in paths:
        for ln in p.read_text(errors="replace").splitlines():
            s = ln.strip()
            if not s or s.startswith("#"):
                continue
            if s.startswith("re:"):
                rules.append((f"blocklist({p.name})", re.compile(s[3:].strip(), re.I)))
            else:
                pre = r"(?<!\w)" if (s[0].isalnum() or s[0] == "_") else ""
                suf = r"(?!\w)" if (s[-1].isalnum() or s[-1] == "_") else ""
                rules.append((f"blocklist({p.name})", re.compile(f"{pre}{re.escape(s)}{suf}", re.I)))
    return rules, paths


def cmd_check(a):
    blocklist_rules, blocklist_paths = load_blocklist(a.redact, target_file=a.file)
    lines = Path(a.file).read_text().splitlines()
    hits = 0
    in_frontmatter = bool(lines and lines[0].strip() == "---")
    for n, ln in enumerate(lines, 1):
        if n > 1 and in_frontmatter and ln.strip() == "---":
            in_frontmatter = False
        for kind, pat in LEAKS.items():
            # Allow `source: gitlab @<user>` in YAML frontmatter
            if kind == "at-handle" and in_frontmatter and re.match(r"^\s*source\s*:", ln):
                continue
            for m in re.finditer(pat, ln, re.I):
                hits += 1
                print(f"{a.file}:{n}: {kind}: {m.group(0)}")
        for label, rx in blocklist_rules:
            for m in rx.finditer(ln):
                hits += 1
                print(f"{a.file}:{n}: {label}: {m.group(0)}")

    bl_note = (
        f" ({len(blocklist_rules)} blocklist rule(s) from {', '.join(str(p) for p in blocklist_paths)})"
        if blocklist_rules
        else " (no local redact.txt blocklist loaded)"
    )
    print(("clean" if not hits else f"{hits} possible leak(s); redact or justify each") + bl_note)
    sys.exit(1 if hits else 0)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)

    s = sub.add_parser("mrs")
    s.add_argument("--since")
    s.add_argument("--until", help="optional inclusive end date YYYY-MM-DD")
    s.add_argument("--user")
    s.add_argument("--desc", type=int, default=240)
    s.add_argument("--lookback", default="18m", help="metadata-only lookback for long-horizon arcs (e.g. 18m, 1y, 0)")
    s.add_argument("--no-jira", action="store_true", help="skip acli Jira enrichment")

    s = sub.add_parser("inspect")
    s.add_argument("targets", nargs="+", help="one or more group/proj!iid refs or Jira KEY-123 ids")
    s.add_argument("--workers", type=int, default=6)

    s = sub.add_parser("mr")
    s.add_argument("ref")

    s = sub.add_parser("jira")
    s.add_argument("key")

    s = sub.add_parser("git")
    s.add_argument("--since")
    s.add_argument("--root", default="~/code")
    s.add_argument("--author")
    s.add_argument("--lookback", default="18m")
    s.add_argument("--no-jira", action="store_true")

    s = sub.add_parser("check")
    s.add_argument("file")
    s.add_argument("--redact", help="optional extra newline-separated blocklist file")

    a = p.parse_args()
    {"mrs": cmd_mrs, "inspect": cmd_inspect, "mr": cmd_mr, "jira": cmd_jira, "git": cmd_git, "check": cmd_check}[a.cmd](a)


if __name__ == "__main__":
    main()
