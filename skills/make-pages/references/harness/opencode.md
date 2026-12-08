# make-pages in OpenCode

- **Desktop app:** show a page with `browser.tabs.open({ path })`. The browser pane refuses files
  outside the workspace or inside hidden folders, which is why pages go in
  `<workspace>/agent-pages/` and never in `~/.opencode/plan/`.
- **TUI/CLI:** `opencode debug agents` shows `deny browser *` and `deny skill browser` on every
  agent; that's the built-in `opencode.browser` plugin when no desktop pane is attached, not a
  broken config. Serve the folder locally and open it with the `browse` MCP:
  `python3 -m http.server 8765 --bind 127.0.0.1 --directory agent-pages`, then
  `http://127.0.0.1:8765/<file>`. Leave `OPENCODE_BROWSER_ALLOW_FILE_URLS` off. Or give the
  absolute path once.
- The same local server lets Code Mode `fetch` a page to check it renders.
- **The Plan agent** can write pages only with edit rules for both `agent-pages/*` and
  `*/agent-pages/*` in `~/.config/opencode/opencode.json` (snippet in the agent-primitives
  README); `**/agent-pages/**` never matches relative workspace paths.
