#!/usr/bin/env python3
"""Build a ZMK user config repo's build.yaml targets locally in Docker.

Mirrors zmkfirmware/zmk .github/workflows/build-user-config.yml:
  * same container image (read from the pinned ZMK checkout, default
    zmkfirmware/zmk-build-arm:stable)
  * west init -l config; west update --fetch-opt=--filter=tree:0
  * west build -s zmk/app -b <board> [-S <snippet>] -- -DZMK_CONFIG=... -DSHIELD=...
    [-DZMK_EXTRA_MODULES=<repo> when the repo has zephyr/module.yml] <cmake-args>
  * artifact <artifact-name or shield-board-zmk>.uf2 (else .bin)

The repo is mounted read-only. The west workspace (Zephyr, modules) is cached
under ~/.cache/keyboard-doctor/zmk/<hash of west.yml>/ and reused; the first
run downloads Zephyr and takes several minutes.

Exit status: 0 all selected targets built, 1 a target failed, 2 usage/setup error.
"""

import argparse
import hashlib
import os
import re
import shlex
import shutil
import subprocess
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import zmkconfig  # noqa: E402

DEFAULT_IMAGE = "zmkfirmware/zmk-build-arm:stable"
CACHE_ROOT = os.path.expanduser("~/.cache/keyboard-doctor/zmk")

ERROR_PATTERNS = [
    re.compile(r"^No board named '"),
    re.compile(r"devicetree error", re.I),
    re.compile(r"^CMake Error"),
    re.compile(r"\berror: "),
    re.compile(r"^FATAL ERROR"),
    re.compile(r"^ERROR: "),
    re.compile(r"undefined reference to"),
    re.compile(r"region `?\w+'? overflowed"),
    re.compile(r"^Error: "),
    re.compile(r"^warning: .*(was assigned the value|undefined symbol)"),  # Kconfig misconfig
]
NOISE = re.compile(r"(ninja: build stopped|^FAILED: |make\[\d+\]|west build: error: argument)")


def read_text(path):
    with open(path, encoding="utf-8", errors="replace") as fh:
        return fh.read()


def first_error(lines, before=3, after=10):
    """Return (line_no, excerpt) of the first real error, or (None, tail)."""
    for idx, line in enumerate(lines):
        if NOISE.search(line):
            continue
        if any(p.search(line) for p in ERROR_PATTERNS):
            lo, hi = max(0, idx - before), min(len(lines), idx + after + 1)
            return idx + 1, "\n".join(lines[lo:hi])
    return None, "\n".join(lines[-25:])


def workspace_for(west_path, cache_root):
    # Normalise whitespace so repos with the same manifest share one workspace.
    with open(west_path, encoding="utf-8") as fh:
        text = "\n".join(line.rstrip() for line in fh.read().strip().splitlines())
    digest = hashlib.sha256(text.encode("utf-8")).hexdigest()
    return os.path.join(cache_root, digest[:16]), digest


def sync_config(west_path, dst):
    """Copy the repo's config dir to dst (the repo itself stays read-only)."""
    src = os.path.dirname(west_path)
    if os.path.isdir(dst):
        shutil.rmtree(dst)
    shutil.copytree(src, dst, ignore=shutil.ignore_patterns(".DS_Store"))


def image_from_workspace(ws):
    wf = os.path.join(ws, "zmk", ".github", "workflows", "build-user-config.yml")
    if os.path.isfile(wf):
        with open(wf, encoding="utf-8") as fh:
            m = re.search(r"image:\s*(\S+)", fh.read())
        if m:
            return m.group(1)
    return None


def docker(image, ws, repo, script, log_path=None, stream=False):
    cmd = ["docker", "run", "--rm", "-v", "%s:/ws" % ws, "-v", "%s:/repo:ro" % repo,
           "-w", "/ws", image, "sh", "-c", script]
    if log_path is None:
        return subprocess.run(cmd).returncode
    with open(log_path, "w", encoding="utf-8") as log:
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                text=True, errors="replace")
        for line in proc.stdout:
            log.write(line)
            if stream:
                sys.stdout.write(line)
        return proc.wait()


def setup_workspace(image, ws, repo, digest, verbose):
    marker = os.path.join(ws, ".kd-west-updated")
    if os.path.isfile(marker) and read_text(marker).strip() == digest:
        return 0
    print("west: initialising/updating workspace %s (first run downloads Zephyr; this takes a while)" % ws,
          flush=True)
    script = ("set -e; [ -d .west ] || west init -l config; "
              "west update --fetch-opt=--filter=tree:0")
    log_path = os.path.join(ws, "west-update.log")
    rc = docker(image, ws, repo, script, log_path=log_path, stream=verbose)
    if rc == 0:
        with open(marker, "w") as fh:
            fh.write(digest)
    else:
        lines = read_text(log_path).splitlines()
        print("west update FAILED (log: %s)\n%s" % (log_path, "\n".join(lines[-20:])))
    return rc


def build_command(target, has_module, out_rel):
    board = str(target["board"])
    west = ["west", "build", "-s", "zmk/app", "-d", "/ws/%s/build/%s" % (out_rel, target["artifact"]),
            "-p", "always", "-b", board]
    if target.get("snippet"):
        west += ["-S", str(target["snippet"])]
    west += ["--", "-DZMK_CONFIG=/ws/%s/config" % out_rel]
    if target.get("shield"):
        west.append("-DSHIELD=%s" % target["shield"])
    if has_module:
        west.append("-DZMK_EXTRA_MODULES=/repo")
    if target.get("cmake-args"):
        west += shlex.split(str(target["cmake-args"]))
    return "west zephyr-export >/dev/null && " + " ".join(shlex.quote(a) for a in west)


def collect_artifact(out, target):
    zdir = os.path.join(out, "build", target["artifact"], "zephyr")
    outdir = os.path.join(out, "artifacts")
    os.makedirs(outdir, exist_ok=True)
    for ext in ("uf2", "bin"):
        src = os.path.join(zdir, "zmk.%s" % ext)
        if os.path.isfile(src):
            dst = os.path.join(outdir, "%s.%s" % (target["artifact"], ext))
            shutil.copyfile(src, dst)
            return dst
    return None


def zmk_compat(out, target):
    cfg = os.path.join(out, "build", target["artifact"], "zephyr", ".config")
    if not os.path.isfile(cfg):
        return None
    return "CONFIG_ZMK_BOARD_COMPAT=y" in read_text(cfg)


def select(targets, wanted):
    if not wanted:
        return list(enumerate(targets, 1))
    chosen = []
    for w in wanted:
        if w.isdigit() and 1 <= int(w) <= len(targets):
            chosen.append((int(w), targets[int(w) - 1]))
            continue
        hits = [(i, t) for i, t in enumerate(targets, 1) if w in (t["artifact"], t.get("shield"))]
        if not hits:
            raise SystemExit("no target matches %r (use --list)" % w)
        chosen.extend(hits)
    return chosen


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0],
                                 epilog="Example: zmk_build.py ~/zmk-config --target settings_reset")
    ap.add_argument("repo", help="path to the ZMK user config repo (has build.yaml and config/west.yml)")
    ap.add_argument("--list", action="store_true", help="list build.yaml targets and exit")
    ap.add_argument("--target", action="append", metavar="N|NAME",
                    help="build only this target: 1-based index, artifact name or shield (repeatable)")
    ap.add_argument("--image", help="override the Docker image (default: the pinned workflow's, else %s)" % DEFAULT_IMAGE)
    ap.add_argument("--cache", default=CACHE_ROOT, help="workspace cache root (default %(default)s)")
    ap.add_argument("--matrix", default="build.yaml", help="build matrix file (default %(default)s)")
    ap.add_argument("-v", "--verbose", action="store_true", help="stream west/compiler output")
    args = ap.parse_args(argv)

    repo = os.path.abspath(os.path.expanduser(args.repo))
    targets = zmkconfig.read_build_targets(repo, args.matrix)
    if not targets:
        print("no targets found in %s" % os.path.join(repo, args.matrix))
        return 2
    if args.list:
        for i, t in enumerate(targets, 1):
            extra = "".join(" %s=%s" % (k, t[k]) for k in ("snippet", "cmake-args") if t.get(k))
            print("%d. %s  board=%s  shield=%s%s" % (i, t["artifact"], t["board"], t.get("shield") or "-", extra))
        return 0

    west_path = zmkconfig.find_west_yml(repo)
    if not west_path:
        print("no config/west.yml in %s" % repo)
        return 2
    if shutil.which("docker") is None:
        print("docker not found on PATH")
        return 2

    ws, digest = workspace_for(west_path, args.cache)
    # Per-repo output dir, so repos sharing a manifest (and a workspace) keep their own builds.
    out_rel = "out/%s-%s" % (os.path.basename(repo), hashlib.sha256(repo.encode()).hexdigest()[:6])
    out = os.path.join(ws, out_rel)
    os.makedirs(os.path.join(out, "logs"), exist_ok=True)
    # ws/config is the west manifest (same content for every repo sharing ws);
    # out/config is what this repo's builds read as ZMK_CONFIG.
    if not os.path.isdir(os.path.join(ws, ".west")):
        sync_config(west_path, os.path.join(ws, "config"))
    sync_config(west_path, os.path.join(out, "config"))
    has_module = os.path.isfile(os.path.join(repo, "zephyr", "module.yml"))
    image = args.image or image_from_workspace(ws) or DEFAULT_IMAGE

    if setup_workspace(image, ws, repo, digest, args.verbose) != 0:
        return 2
    pinned_image = image_from_workspace(ws)
    if not args.image and pinned_image and pinned_image != image:
        print("note: pinned workflow uses %s; switching from %s" % (pinned_image, image))
        image = pinned_image

    print("image %s  workspace %s%s" % (image, ws, "  (repo added as ZMK_EXTRA_MODULES)" if has_module else ""))
    failures = 0
    chosen = select(targets, args.target)
    for idx, t in chosen:
        label = "[%d/%d] %s (%s%s)" % (idx, len(targets), t["artifact"], t["board"],
                                         ", shield " + t["shield"] if t.get("shield") else "")
        print(label + " ...", flush=True)
        log_path = os.path.join(out, "logs", "%s.log" % t["artifact"])
        start = time.time()
        rc = docker(image, ws, repo, build_command(t, has_module, out_rel), log_path=log_path, stream=args.verbose)
        took = time.time() - start
        artifact = collect_artifact(out, t) if rc == 0 else None
        if rc == 0 and artifact:
            print("  PASS  %.0fs  artifact: %s" % (took, artifact))
            if zmk_compat(out, t) is False:
                print("  warn  CONFIG_ZMK_BOARD_COMPAT is not set: the board has no ZMK variant selected; "
                      "CI fails this when a //zmk variant exists")
        else:
            failures += 1
            lines = read_text(log_path).splitlines()
            line_no, excerpt = first_error(lines)
            where = "first error at log line %d" % line_no if line_no else "no error line matched; log tail"
            print("  FAIL  %.0fs  %s (log: %s)" % (took, where, log_path))
            print("\n".join("    | " + l for l in excerpt.splitlines()))
    print("%d/%d target(s) built" % (len(chosen) - failures, len(chosen)))
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
