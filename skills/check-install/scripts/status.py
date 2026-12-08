#!/usr/bin/env python3
"""Reports what each chosen harness loads of agent-primitives on this machine. Read-only.

    status.py [--harness all|<name>[,<name>…]] [--workspace DIR]

Writes JSON: per harness, every source of our skill and command names (user folders, the
workspace, OpenCode's config, installed plugins) and findings: duplicates, broken links, names
that collide with a built-in, missing one-time settings, leftovers of the old setup rule, and
paths it couldn't check. It never writes anything. Python 3.9+, standard library only.
"""
import argparse
import json
import os
import subprocess
import sys

sys.dont_write_bytecode = True  # leave the installed skill folder untouched
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import harness_data as hd  # noqa: E402

README = "https://github.com/Tyler-Reagan/agent-primitives#"
MARKER = "<!-- agent-primitives:begin -->"


def finding(kind, severity, message, fix=None, paths=None, readme=None, also_affects=None):
    f = {"type": kind, "severity": severity, "message": message}
    if fix:
        f["fix"] = fix
    if paths:
        f["paths"] = paths
    if readme:
        f["readme"] = README + readme.lstrip("#")
    if also_affects:
        f["also_affects"] = also_affects
    return f


def detect(data):
    signals = [f"{v}={os.environ[v]}" for h in data["harnesses"].values() for v in h.get("env", []) if os.environ.get(v)]
    current = next((h for h in data["detect_order"] if any(os.environ.get(v) for v in data["harnesses"][h].get("env", []))), None)
    return current, signals


def opencode_config(h):
    for p in h.get("config", {}).get("files", []):
        p = hd.expand(p)
        if os.path.isfile(p):
            return p
    return None


def our_plugin_roots(h, findings):
    """Install folders of the agent-primitives plugin for harness h."""
    ip, plugin = h.get("installed_plugins"), h.get("plugin")
    if not ip or not plugin:
        return []
    candidates = []
    try:
        if ip["layout"] == "claude-index":
            index = hd.expand(ip["index"])
            if not os.path.isfile(index):
                return []
            with open(index, encoding="utf-8") as f:
                for entries in json.load(f).get("plugins", {}).values():
                    candidates += [e["installPath"] for e in entries if e.get("installPath")]
        elif ip["layout"] == "plugin-folders":
            root = hd.expand(ip["root"])
            if not os.path.isdir(root):
                return []
            candidates = [os.path.join(root, e) for e in sorted(os.listdir(root))]
        elif ip["layout"] == "marketplace-cache":
            root = hd.expand(ip["root"])
            if not os.path.isdir(root):
                return []
            for market in sorted(os.listdir(root)):
                mdir = os.path.join(root, market)
                for name in sorted(os.listdir(mdir)) if os.path.isdir(mdir) else []:
                    pdir = os.path.join(mdir, name)
                    copies = [os.path.join(pdir, c) for c in os.listdir(pdir)] if os.path.isdir(pdir) else []
                    copies = [c for c in copies if os.path.isdir(c)]
                    if copies:
                        candidates.append(max(copies, key=os.path.getmtime))  # the newest cached copy
        else:
            findings.append(finding("couldnt-check", "warning",
                                    f"Where {h['label']} plugin installs land is unverified, so an agent-primitives plugin install isn't checked."))
            return []
    except (OSError, ValueError, KeyError) as e:
        findings.append(finding("couldnt-check", "warning", f"Couldn't read {h['label']}'s installed plugins: {e}"))
        return []
    roots = []
    for c in candidates:
        try:
            _, manifest = hd.find_manifest(c, plugin)
        except (OSError, ValueError):
            continue
        if manifest.get("name") == "agent-primitives":
            roots.append(c)
    return roots


def sources_for(hname, h, data, workspace, findings):
    out = []

    def add(kind, name, path, origin):
        out.append({"kind": kind, "name": name, "path": path, "from": origin})

    for kind, name, p in hd.folder_loads("", {k: [hd.expand(f, h) for f in fs] for k, fs in h.get("user", {}).items()}):
        add(kind, name, p, "user")
    for kind, name, p in hd.folder_loads(workspace, h.get("workspace", {})):
        add(kind, name, os.path.join(workspace, p), "workspace")
    cfg = opencode_config(h) if h.get("config") else None
    if cfg:
        try:
            paths = hd.load_jsonc(cfg).get(h["config"]["skill_paths_key"], []) or []
        except (OSError, ValueError) as e:
            findings.append(finding("couldnt-check", "warning", f"Couldn't parse {cfg}: {e}", paths=[cfg]))
            paths = []
        for sp in paths:
            for name, p in hd.items("", hd.expand(sp), {"layout": "folder"}):
                add("skill", name, p, f"config ({cfg})")
    for root in our_plugin_roots(h, findings):
        for kind, name, p in hd.plugin_loads(root, h["plugin"]):
            if kind in ("skill", "command"):
                add(kind, name, os.path.join(root, p), "plugin")

    ours, retired = data["our_names"], data.get("retired_names", {})
    names = {k: set(ours.get(k, [])) | set(retired.get(k, [])) for k in ("skill", "command")}
    every = names["skill"] | names["command"]
    keep = []
    for s in out:
        if s["name"] in (every if h["shared_namespace"] else names.get(s["kind"], set())):
            s["retired"] = s["name"] in retired.get(s["kind"], [])
            s["real"] = os.path.realpath(s["path"])
            s["broken"] = os.path.islink(s["path"]) and not os.path.exists(s["path"])
            keep.append(s)
    return keep


def readers_of(path, data, exclude):
    """Other harnesses whose user folders contain path."""
    parent = os.path.dirname(os.path.abspath(path))
    return sorted(n for n, h in data["harnesses"].items() if n != exclude and any(
        os.path.abspath(hd.expand(f, h)) == parent for fs in h.get("user", {}).values() for f in fs))


def check_harness(hname, data, workspace):
    h = data["harnesses"][hname]
    findings = []
    home = hd.harness_home(h)
    result = {"label": h["label"], "home": home}
    if not os.path.isdir(home):
        result.update(installed=False, sources=[], findings=[finding("not-installed", "info", f"{h['label']} isn't on this machine ({home} doesn't exist); skipped.")])
        return result
    result["installed"] = True
    sources = sources_for(hname, h, data, workspace, findings)
    result["sources"] = sources

    for s in sources:
        if s["retired"] and s["from"] != "plugin":
            findings.append(finding("retired", "problem", f"'{s['name']}' is a former agent-primitives name, left installed ({s['from']}).",
                                    fix=f"rm -r '{s['path']}'", paths=[s["path"]], readme="#quick-start"))
        elif s["broken"]:
            findings.append(finding("broken-link", "problem", f"'{s['name']}' is a broken link ({s['from']}).",
                                    fix=f"rm '{s['path']}' (then reinstall it if you still want it)", paths=[s["path"]],
                                    readme="#quick-start", also_affects=readers_of(s["path"], data, hname) if s["from"] == "user" else None))

    groups = {}
    for s in sources:
        if not s["broken"] and not s["retired"]:
            groups.setdefault(s["name"] if h["shared_namespace"] else (s["kind"], s["name"]), []).append(s)
    for key, ss in sorted(groups.items(), key=lambda kv: str(kv[0])):
        reals = {s["real"] for s in ss}
        if len(reals) > 1:
            name = ss[0]["name"]
            others = sorted({o for s in ss if s["from"] == "user" for o in readers_of(s["path"], data, hname)})
            findings.append(finding("duplicate", "problem",
                                    f"{h['label']} loads '{name}' from {len(reals)} places: " + "; ".join(f"{s['from']} {s['path']}" for s in ss),
                                    fix="Keep one install route per harness: remove the extra copies (or uninstall the plugin).",
                                    paths=[s["path"] for s in ss], readme="#quick-start", also_affects=others or None))

    builtins = h.get("builtin_commands", {})
    seen = set()
    for s in sources:
        if s["from"] != "plugin" and s["name"] in builtins and s["name"] not in seen:
            seen.add(s["name"])
            intended = hname == "opencode" and s["name"] == "review"
            findings.append(finding("builtin", "info" if intended else "problem",
                                    f"'{s['name']}' {builtins[s['name']]}.", paths=[s["path"]],
                                    fix=None if intended else "Install through the plugin, whose names are namespaced, or remove this copy.",
                                    readme="#quick-start"))

    if not sources and not any(f["type"] == "couldnt-check" for f in findings):
        findings.append(finding("not-found", "info", f"No agent-primitives skills or commands found for {h['label']}.",
                                fix="Install it as the README's Quick Start says for this harness.", readme="#quick-start"))

    findings += old_rule(h)
    for st in data["settings"]:
        if st["harness"] == hname:
            findings += check_setting(st, h)
    result["findings"] = findings
    return result


def old_rule(h):
    r = h.get("old_rule")
    if not r:
        return []
    out = []
    p = hd.expand(r["path"], h)
    try:
        if r["kind"] == "file" and os.path.isfile(p):
            out.append(finding("old-rule", "problem", "The capability rule setup-agent-primitives wrote is left over; skills no longer use it.",
                               fix=f"rm '{p}'", paths=[p]))
        elif r["kind"] == "markers" and os.path.isfile(p) and MARKER in open(p, encoding="utf-8").read():
            out.append(finding("old-rule", "problem", "The capability rule block setup-agent-primitives wrote is left over; skills no longer use it.",
                               fix=f"Delete the lines from '<!-- agent-primitives:begin -->' to '<!-- agent-primitives:end -->' in {p}", paths=[p]))
        if r.get("config_instructions"):
            cfg = opencode_config(h)
            if cfg and any(str(i).endswith("agent-primitives.md") for i in hd.load_jsonc(cfg).get("instructions", []) or []):
                out.append(finding("old-rule", "problem", "OpenCode's config still lists the old capability rule in 'instructions'.",
                                   fix=f"Remove the agent-primitives.md entry from 'instructions' in {cfg}", paths=[cfg]))
    except (OSError, ValueError) as e:
        out.append(finding("couldnt-check", "warning", f"Couldn't check for the old rule at {p}: {e}", paths=[p]))
    return out


def global_gitignore():
    try:
        p = subprocess.run(["git", "config", "--global", "--get", "core.excludesFile"], capture_output=True, text=True).stdout.strip()
    except OSError:
        p = ""
    if p:
        return os.path.expanduser(p)
    return os.path.join(os.environ.get("XDG_CONFIG_HOME") or os.path.expanduser("~/.config"), "git", "ignore")


def check_setting(st, h):
    if st["check"] == "global-gitignore":
        p = global_gitignore()
        try:
            lines = [l.strip() for l in open(p, encoding="utf-8")] if os.path.isfile(p) else []
        except OSError as e:
            return [finding("couldnt-check", "warning", f"Couldn't read {p}: {e}", paths=[p])]
        if any(l.strip("/").removeprefix("**/") == "agent-pages" for l in lines):
            return []
        return [finding("setting", "problem", f"agent-pages/ isn't in your global gitignore: {st['why']}.",
                        fix=f"echo '{st['entry']}' >> {p}", paths=[p], readme=st["readme"])]
    if st["check"] == "opencode-plan-edit":
        cfg = opencode_config(h)
        if not cfg:
            return [finding("setting", "problem", f"No OpenCode config, so the Plan agent can't write pages: {st['why']}.",
                            fix="Create ~/.config/opencode/opencode.json with the Plan-agent snippet", readme=st["readme"])]
        try:
            perms = ((hd.load_jsonc(cfg).get("agents") or {}).get("plan") or {}).get("permissions") or []
        except (OSError, ValueError) as e:
            return [finding("couldnt-check", "warning", f"Couldn't parse {cfg}: {e}", paths=[cfg])]
        allowed = {p.get("resource") for p in perms if isinstance(p, dict) and p.get("action") == "edit" and p.get("effect") == "allow"}
        missing = [r for r in st["resources"] if r not in allowed]
        if missing:
            return [finding("setting", "problem", f"OpenCode's Plan agent lacks edit permission for {', '.join(missing)}: {st['why']}.",
                            fix=f"Add the Plan-agent permissions snippet to {cfg}", paths=[cfg], readme=st["readme"])]
        return []
    return [finding("couldnt-check", "warning", f"Unknown setting check '{st['check']}' in harness-paths.json")]


def main():
    data = hd.load_data()
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--harness", default="all", help="all, or a comma-separated list of: " + ", ".join(data["harnesses"]))
    ap.add_argument("--workspace", default=os.getcwd(), help="the project to check workspace folders in (default: the current directory)")
    a = ap.parse_args()
    chosen = list(data["harnesses"]) if a.harness == "all" else [x.strip() for x in a.harness.split(",") if x.strip()]
    unknown = [x for x in chosen if x not in data["harnesses"]]
    if unknown:
        ap.error(f"unknown harness {', '.join(unknown)} (choose from {', '.join(data['harnesses'])}, or all)")
    current, signals = detect(data)
    out = {"data_checked": data["checked"], "workspace": os.path.abspath(a.workspace), "current": current, "signals": signals,
           "harnesses": {n: check_harness(n, data, os.path.abspath(a.workspace)) for n in chosen},
           "global": [f for st in data["settings"] if st["harness"] is None for f in check_setting(st, None)]}
    json.dump(out, sys.stdout, indent=2)
    print()


if __name__ == "__main__":
    main()
