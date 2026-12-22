# Sourced by the scripts that need Python 3.11+ (tomllib): sets PYTHON, or explains and fails.
# macOS's /usr/bin/python3 is 3.9, so a newer one (Homebrew, uv, pyenv) has to come first on PATH,
# or be named in AGENT_PRIMITIVES_PYTHON.

PYTHON=
for p in "${AGENT_PRIMITIVES_PYTHON:-}" python3 python3.14 python3.13 python3.12 python3.11; do
  [ -n "$p" ] || continue
  command -v "$p" >/dev/null 2>&1 || continue
  if "$p" -c 'import sys; sys.exit(sys.version_info < (3, 11))' 2>/dev/null; then
    PYTHON=$p
    break
  fi
done
if [ -z "$PYTHON" ]; then
  echo "Needs Python 3.11 or newer (for tomllib); found none on PATH. Install one (brew install python) or set AGENT_PRIMITIVES_PYTHON." >&2
  return 1 2>/dev/null || exit 1
fi
