"""Shared helpers for zmk_check.py and zmk_build.py (Python 3 stdlib only).

Reads a ZMK user config repo: config/west.yml, build.yaml, the CI workflow,
and works out which ZMK era (main or v0.3) it targets.
"""

import hashlib
import os
import re

CACHE_ROOT = os.path.expanduser("~/.cache/keyboard-doctor/zmk")
SHA_RE = re.compile(r"^[0-9a-f]{7,40}$")
V03_RE = re.compile(r"^v0\.3(\.\d+)?(-branch)?$")
RELEASE_RE = re.compile(r"^v\d+\.\d+(\.\d+)?(-branch)?$")


def read_text(path):
    with open(path, encoding="utf-8", errors="replace") as fh:
        return fh.read()


def workspace_for(west_path, cache_root=CACHE_ROOT):
    """Return (ws_dir, sha256_digest) for a normalised west.yml manifest."""
    text = "\n".join(line.rstrip() for line in read_text(west_path).strip().splitlines())
    digest = hashlib.sha256(text.encode("utf-8")).hexdigest()
    return os.path.join(cache_root, digest[:16]), digest


# ---------------------------------------------------------------- YAML subset

class YamlError(ValueError):
    """A YAML file that parse_yaml_subset cannot read faithfully."""


# A plain YAML scalar cannot start with these, so quoted and mid-string uses are unaffected.
UNSUPPORTED = {"{": "flow mapping", "&": "anchor", "*": "alias", "|": "block scalar", ">": "block scalar",
               "!": "tag", "%": "directive", "@": "reserved character", "`": "reserved character",
               "#": "comment", ",": "leading comma", "]": "stray bracket", "}": "stray brace"}

QUOTED = r""""(?:[^"\\]|\\.)*"|'(?:[^']|'')*'"""
# indentation, "- " and "key: ": what may precede a value on a line
PREFIX_RE = re.compile(r"""\s*(?:-(?:\s+|$))?(?:(?:%s|[^\s'"#\[{][^#]*?):(?:\s+|$))?""" % QUOTED)
# quotes (and so "#" inside them) only count when the value itself is quoted or a flow list
OPAQUE_RE = re.compile(r"""%s|\[(?:%s|[^\]'"#]|(?<![ \t])#)*\]""" % (QUOTED, QUOTED))
FLOW_ITEM_RE = re.compile(r"""\s*(%s|[^\s,'"\[\]{}?:][^,\[\]{}]*?)\s*(?:,|$)""" % QUOTED)


def _strip_comment(line):
    start = PREFIX_RE.match(line).end()
    opaque = OPAQUE_RE.match(line, start)
    if opaque:
        start = opaque.end()
    comment = re.compile(r"(?:^|(?<=[ \t]))#").search(line, start)
    return line[:comment.start() if comment else len(line)].rstrip(" \t")


def _unquote(text):
    if not re.fullmatch(QUOTED, text):
        raise ValueError("unsupported YAML quoting (multi-line, unterminated or trailing text): %s" % text)
    if text[0] == "'":
        return text[1:-1].replace("''", "'")
    if any(c not in '"\\' for c in re.findall(r"\\(.)", text)):
        raise ValueError("unsupported YAML escape (only \\\" and \\\\ are read): %s" % text)
    return re.sub(r"\\(.)", r"\1", text[1:-1])


def _flow_list(text):
    if not text.endswith("]"):
        raise ValueError("unsupported YAML multi-line flow list (keep it on one line): %s" % text)
    inner, items, pos = text[1:-1].rstrip(" \t"), [], 0
    while pos < len(inner):
        m = FLOW_ITEM_RE.match(inner, pos)
        if not m:
            raise ValueError("unsupported YAML flow list: %s" % text)
        items.append(_scalar(m.group(1)))
        pos = m.end()
    return items


def _scalar(text):
    text = text.strip(" \t")
    if text in ("", "~", "null", "Null", "NULL"):
        return None
    if text[0] in "'\"":
        return _unquote(text)
    if text[0] == "[":
        return _flow_list(text)
    if text[0] in UNSUPPORTED:
        raise ValueError("unsupported YAML %s (use block style, or quote a literal value): %s"
                         % (UNSUPPORTED[text[0]], text))
    if re.match(r"[-?:]([ \t]|$)", text) or re.search(r":([ \t]|$)", text):
        raise ValueError("unsupported YAML nested '-', '?' or ':' (use block style, or quote it): %s" % text)
    if text in ("true", "false"):
        return text == "true"
    return text  # numbers stay text: int() would eat a revision's leading zeros


def _split_key(text):
    """'key: value' -> (key, value) or None when text is not a mapping entry."""
    m = re.match(r"^([^:'\"\[\]{}]+?|'[^']*'|\"[^\"]*\"):(\s+(.*))?$", text)
    if not m:
        return None
    if m.group(1).strip() == "<<":
        raise ValueError("unsupported YAML merge key: %s" % text)
    return _scalar(m.group(1)), (m.group(3) or "")


def parse_yaml_subset(text):
    """Parse the block-style YAML used by west.yml and build.yaml.

    Supports one document of nested mappings, sequences of scalars or
    mappings, one-line quoted scalars and flow lists, and comments.
    Anything else raises ValueError rather than being guessed at.
    """
    lines, started, ended = [], False, False
    for raw in text.splitlines():
        line = _strip_comment(raw)
        body = line.lstrip(" \t")
        if not body:
            continue
        if line == "...":
            ended = True
            continue
        if ended or (line == "---" and started):
            raise ValueError("unsupported YAML: more than one document")
        started = True
        if line == "---":
            continue
        if line.startswith("--- "):
            raise ValueError("unsupported YAML content on the '---' line: %s" % line)
        indent = len(line) - len(line.lstrip(" "))
        if line[indent] == "\t":
            raise ValueError("unsupported YAML tab indentation at: %s" % body)
        lines.append((indent, body))
    value, end = _parse_block(lines, 0, lines[0][0] if lines else 0)
    if end < len(lines):
        raise ValueError("unexpected indent at: %s" % lines[end][1])
    return value


def _parse_block(lines, i, indent):
    if i >= len(lines):
        return None, i
    if lines[i][1].startswith("- ") or lines[i][1] == "-":
        return _parse_seq(lines, i, indent)
    return _parse_map(lines, i, indent)


def _parse_map(lines, i, indent, into=None):
    result = {} if into is None else into
    while i < len(lines):
        ind, text = lines[i]
        if ind < indent or text.startswith("- "):
            break
        if ind > indent:
            raise ValueError("unexpected indent at: %s" % text)
        kv = _split_key(text)
        if kv is None:
            _scalar(text)  # names the unsupported syntax, if that is the cause
            raise ValueError("expected 'key: value' at: %s" % text)
        key, rest = kv
        if key in result:
            raise ValueError("duplicate key: %s" % text)
        i += 1
        if rest:
            result[key] = _scalar(rest)
        elif i < len(lines) and (lines[i][0] > indent or
                                 (lines[i][0] == indent and lines[i][1].startswith("- "))):
            result[key], i = _parse_block(lines, i, lines[i][0])
        else:
            result[key] = None
    return result, i


def _parse_seq(lines, i, indent):
    result = []
    while i < len(lines):
        ind, text = lines[i]
        if ind != indent or not (text.startswith("- ") or text == "-"):
            break
        body = text[1:].strip(" \t")
        i += 1
        if not body:
            item, i = _parse_block(lines, i, lines[i][0]) if i < len(lines) and lines[i][0] > indent else (None, i)
            result.append(item)
            continue
        kv = _split_key(body)
        if kv is None:
            result.append(_scalar(body))
            continue
        # "- key: value" starts a mapping whose other keys sit at indent + 2
        item_indent = indent + (len(text) - len(body))
        item = {}
        key, rest = kv
        if rest:
            item[key] = _scalar(rest)
        elif i < len(lines) and lines[i][0] > item_indent:
            item[key], i = _parse_block(lines, i, lines[i][0])
        else:
            item[key] = None
        if i < len(lines) and lines[i][0] == item_indent and not lines[i][1].startswith("- "):
            item, i = _parse_map(lines, i, item_indent, into=item)
        result.append(item)
    return result, i


def load_yaml(path):
    with open(path, encoding="utf-8-sig") as fh:
        try:
            return parse_yaml_subset(fh.read())
        except ValueError as err:
            raise YamlError("%s: %s" % (path, err)) from err


# ---------------------------------------------------------------- repo model

def find_west_yml(repo):
    for rel in ("config/west.yml", "west.yml"):
        path = os.path.join(repo, rel)
        if os.path.isfile(path):
            return path
    return None


def read_west(repo):
    path = find_west_yml(repo)
    if not path:
        return None
    data = load_yaml(path) or {}
    manifest = data.get("manifest") or {}
    return {
        "path": path,
        "defaults": manifest.get("defaults") or {},
        "remotes": manifest.get("remotes") or [],
        "projects": manifest.get("projects") or [],
        "self": manifest.get("self") or {},
    }


def zmk_project(west):
    for proj in (west or {}).get("projects", []):
        if isinstance(proj, dict) and proj.get("name") == "zmk":
            return proj
    return None


def project_revision(west, proj):
    """Revision a project resolves to; west's own default is 'master'."""
    if proj.get("revision") is not None:
        return str(proj["revision"]), "own"
    default = (west.get("defaults") or {}).get("revision")
    if default is not None:
        return str(default), "defaults"
    return "master", "west-default"


def read_build_targets(repo, matrix_path="build.yaml"):
    """Expand build.yaml like the GitHub Actions matrix does: board x shield
    cross product from top-level lists, plus every `include` entry."""
    path = os.path.join(repo, matrix_path)
    if not os.path.isfile(path):
        return []
    data = load_yaml(path) or {}
    targets = []
    boards = data.get("board") or []
    shields = data.get("shield") or [None]
    if isinstance(boards, str):
        boards = [boards]
    if isinstance(shields, str):
        shields = [shields]
    for board in boards:
        for shield in shields:
            targets.append({"board": board, "shield": shield})
    for entry in data.get("include") or []:
        if isinstance(entry, dict) and entry.get("board"):
            targets.append(dict(entry))
    for t in targets:
        t["artifact"] = artifact_name(t)
    return targets


def artifact_name(target):
    """Mirror build-user-config.yml: artifact-name, else '<shield>-<board with / -> _>-zmk'."""
    if target.get("artifact-name"):
        return str(target["artifact-name"])
    board = str(target["board"]).replace("/", "_")
    shield = target.get("shield")
    return ("%s-" % shield if shield else "") + board + "-zmk"


def workflow_refs(repo):
    """[(file, ref)] for every `uses: zmkfirmware/zmk/...build-user-config.yml@ref`."""
    found = []
    wf_dir = os.path.join(repo, ".github", "workflows")
    if not os.path.isdir(wf_dir):
        return found
    for name in sorted(os.listdir(wf_dir)):
        if not name.endswith((".yml", ".yaml")):
            continue
        with open(os.path.join(wf_dir, name), encoding="utf-8") as fh:
            for line in fh:
                m = re.search(r"uses:\s*['\"]?[\w.-]+/zmk/\.github/workflows/build-user-config\.yml@([^\s'\"#]+)", line)
                if m:
                    found.append((name, m.group(1)))
    return found


def board_era(board):
    """'main' for HWMv2 IDs (qualifiers or revision), 'v0.3' for flat IDs."""
    return "main" if ("/" in board or "@" in board) else "v0.3"


def detect_version(repo):
    """Work out the ZMK era from the three signals.

    Returns dict(version, conflict, reasons, revision, targets). version is
    'main', 'v0.3' or 'unknown', taken from the strongest signal available:
    the west.yml zmk revision, then the CI workflow ref, then the board IDs
    (majority). conflict is True when another signal points the other way.
    """
    west = read_west(repo)
    reasons, signals = [], []
    revision = None
    proj = zmk_project(west) if west else None
    if proj:
        revision, _ = project_revision(west, proj)
        if V03_RE.match(revision):
            signals.append(("west.yml", "v0.3"))
            reasons.append("west.yml zmk revision %s is the v0.3 release" % revision)
        elif revision == "main":
            signals.append(("west.yml", "main"))
            reasons.append("west.yml zmk revision is the floating branch 'main'")
        elif SHA_RE.match(revision):
            reasons.append("west.yml zmk revision is a SHA (%s); era read from the other signals" % revision[:12])
        else:
            reasons.append("west.yml zmk revision '%s' is not a known release" % revision)
    for name, ref in workflow_refs(repo):
        if V03_RE.match(ref):
            signals.append(("workflow %s" % name, "v0.3"))
        elif ref == "main":
            signals.append(("workflow %s" % name, "main"))
    targets = read_build_targets(repo)
    eras = [board_era(str(t["board"])) for t in targets]
    board_signal = None
    if eras:
        if len(set(eras)) == 1:
            board_signal = eras[0]
            signals.append(("build.yaml boards", board_signal))
            reasons.append("build.yaml board IDs are %s" % ("qualified (HWMv2)" if board_signal == "main" else "flat"))
        else:
            board_signal = max(set(eras), key=eras.count)
            reasons.append("build.yaml mixes flat and qualified board IDs")
    version = signals[0][1] if signals else (board_signal or "unknown")
    conflict = any(era != version for _, era in signals) or (board_signal is not None and len(set(eras)) > 1)
    return {"version": version, "conflict": conflict, "signals": signals, "reasons": reasons,
            "revision": revision, "targets": targets}
