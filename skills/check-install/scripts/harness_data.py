"""What each harness loads, from references/harness-paths.json.

Shared by status.py (this machine) and the repo's scripts/validate.sh (the repo itself), so the two
can't disagree about what a harness loads. Python 3.9+, standard library only.
"""
import json
import os
import re

DATA_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "references", "harness-paths.json")


def load_data(path=DATA_PATH):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def harness_home(h):
    """The folder that marks harness h as installed (its home_env overrides it)."""
    env = h.get("home_env")
    return os.environ[env] if env and os.environ.get(env) else os.path.expanduser(h["home"])


def expand(path, h=None):
    if h is not None:
        path = path.replace("{home}", harness_home(h))
    return os.path.expanduser(path)


def items(root, folder, kind):
    """(name, path relative to root) of each primitive in root/folder, per the kind's layout.

    A broken symlink still counts, so callers can report it.
    """
    path = os.path.join(root, folder)
    if not os.path.isdir(path):
        return []
    out = []
    for e in sorted(os.listdir(path)):
        p = os.path.join(path, e)
        rel = os.path.join(folder, e)
        if kind.get("layout", "folder") == "folder":
            if os.path.isfile(os.path.join(p, "SKILL.md")) or (os.path.islink(p) and not os.path.exists(p)):
                out.append((e, rel))
        elif os.path.splitext(e)[1] in kind.get("ext", []) and (os.path.isfile(p) or os.path.islink(p)):
            out.append((os.path.splitext(e)[0], rel))
    return out


def _clean(p):
    p = p[2:] if p.startswith("./") else p
    return os.path.normpath(p)


def find_manifest(root, plugin):
    """(relative path, parsed manifest) of the first manifest present, else (None, {})."""
    for m in plugin["manifests"]:
        if os.path.isfile(os.path.join(root, m)):
            with open(os.path.join(root, m), encoding="utf-8") as f:
                return m, json.load(f)
    return None, {}


def plugin_folders(root, plugin):
    """Per kind, the folders a native plugin install loads from root, and problems with the manifest.

    Returns ({kind_name: [(folder, kind)]}, manifest_path, problems).
    """
    manifest_path, manifest = find_manifest(root, plugin)
    folders, problems = {}, []
    for kind_name, kind in plugin["kinds"].items():
        chosen = [kind["default"]]
        listed = manifest.get(kind.get("key", ""), None) if kind.get("key") else None
        if listed is not None:
            listed = [_clean(x) for x in ([listed] if isinstance(listed, str) else listed)]
            for x in listed:
                if not os.path.exists(os.path.join(root, x)):
                    problems.append(f"{manifest_path}: {kind['key']} lists {x}, which doesn't exist")
            chosen = listed if kind.get("manifest") == "replace" else chosen + listed
        folders[kind_name] = [(f, kind) for f in dict.fromkeys(chosen)]
    return folders, manifest_path, problems


def plugin_loads(root, plugin):
    """[(kind, name, path relative to root)] a native plugin install loads from root."""
    folders, _, _ = plugin_folders(root, plugin)
    return [(k, n, p) for k, fs in folders.items() for f, kind in fs for n, p in items(root, f, kind)]


def kind_layout(kind_name):
    return {"layout": "folder"} if kind_name == "skill" else {"layout": "file", "ext": [".md"]}


def folder_loads(root, folders_by_kind):
    """[(kind, name, path)] from a {kind: [folder]} map such as a harness's 'workspace' or 'user'."""
    out = []
    for kind_name, folders in folders_by_kind.items():
        for f in folders:
            out += [(kind_name, n, p) for n, p in items(root, f, kind_layout(kind_name))]
    return out


def load_jsonc(path):
    """Parse JSON with // and /* */ comments and trailing commas (OpenCode's config)."""
    with open(path, encoding="utf-8") as f:
        text = f.read()
    out, i, n = [], 0, len(text)
    while i < n:
        c = text[i]
        if c == '"':
            j = i + 1
            while j < n and text[j] != '"':
                j += 2 if text[j] == "\\" else 1
            out.append(text[i:j + 1])
            i = j + 1
        elif text.startswith("//", i):
            j = text.find("\n", i)
            i = n if j < 0 else j
        elif text.startswith("/*", i):
            j = text.find("*/", i + 2)
            i = n if j < 0 else j + 2
        else:
            out.append(c)
            i += 1
    return json.loads(re.sub(r",(\s*[}\]])", r"\1", "".join(out)))
