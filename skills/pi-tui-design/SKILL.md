---
name: pi-tui-design
description: Designs and builds Pi terminal UI extensions (dialogs, overlays, widgets, footers, tool renderers) with pi-tui and pi-coding-agent. Use when creating or reviewing Pi TUI components, custom dialogs, popups, status lines, or keyboard-driven UI.
license: MIT
metadata:
  author: Tyler Reagan (https://github.com/Tyler-Reagan), adapted from joelhooks/pi-tools (pi-tui-design)
---

# Pi TUI Design

## Overview

Pi extensions render inside a real terminal, not a browser. Design with the components the harness already ships, keep every line inside its width, handle keyboard focus explicitly, and use the injected theme. The result should look like Pi's own UI and survive narrow terminals, wide characters, resizes, and theme changes.

This skill targets the packages Pi-Bolt loads: `@earendil-works/pi-tui` and `@earendil-works/pi-coding-agent`. It is a port of `joelhooks/pi-tools` `pi-tui-design`, updated for the current package names and this workspace's dialog conventions.

## When to Use

- Building a custom Pi dialog, overlay, browser, widget, status line, footer, or tool renderer with `ctx.ui.custom`, `ctx.ui.setWidget`, `ctx.ui.setStatus`, `ctx.ui.setFooter`, or `renderCall`/`renderResult`.
- Reviewing an existing Pi extension for clipping, focus bugs, theme drift, leaked timers, or inconsistent dialog behavior.
- Choosing between built-in `ctx.ui.select/confirm/input/editor` and a custom component.
- Not for plain prompts with no custom rendering, keyboard handling, or layout: use `ctx.ui.select`, `ctx.ui.confirm`, `ctx.ui.input`, or `ctx.ui.editor` first.

## Scope

Covers extension TUI code using `@earendil-works/pi-tui` and `@earendil-works/pi-coding-agent`. In the `pi-magus` repo, reuse `lib/dialog.ts` instead of re-implementing the frame and sizing helpers. For other repos, copy the small patterns from `references/examples.md`.

## Process

### 1. Pick the delivery surface

| Surface | Use for | API |
| --- | --- | --- |
| Built-in prompt | Simple confirm, selection, single-line or multi-line text | `ctx.ui.select`, `confirm`, `input`, `editor` |
| Inline dialog | Linear flow, or anything strongly tied to the conversation itself | `ctx.ui.custom` without `overlay` |
| Popup dialog | Browsing or displaying all content up front, legend-style | `ctx.ui.custom` with `overlay: true` |
| Persistent widget | Ambient status while the agent works | `ctx.ui.setWidget` |
| Status | One short status line | `ctx.ui.setStatus` |
| Footer | Persistent footer segments or replacement | `ctx.ui.setFooter` |
| Tool renderer | Custom output for one tool call | `renderCall` / `renderResult` |
| Custom editor | Replace the core input editor | `ctx.ui.setEditorComponent` |

Do not create a second terminal renderer inside a custom component; return lines from `Component.render(width)`.

### 2. Dialog taxonomy (workspace rule)

- **Inline** is for linear flows or dialog content strongly tied to the conversation: `answer`, `loop` setup. Use `ctx.ui.custom` with no `overlay`. The transcript stays visible above; the dialog takes the composer area.
- **Popup** is for browsing or showing all content up front: `files`, `branches`, `shortcuts` (legend-style). Use `overlay: true` with a centered box such as `{ anchor: "center", width: "80%", maxHeight: "80%", margin: 1 }`.
- **Built-in prompts** win whenever they do the job; custom dialogs are for custom layout, keyboard flow, or multi-field editing.
- Popup height is clipped by the overlay limit. Compute the visible row budget from the overlay `maxHeight` and margin (see `popupMaxLines` in `references/examples.md` or `lib/dialog.ts` in `pi-magus`) before rendering. Never let the footer or confirm/cancel controls fall below the clip line.
- When a popup switches into an edit sub-mode, hide fixed chrome that no longer fits, keep warnings to one line, and leave the footer visible.
- Report waiting dialogs with `blocked: { kind: "question", message: "..." }` (or the matching kind) so Pi can report blocked status. Do not call `OverlayHandle.hide()` on a `ctx.ui.custom` overlay; call `done(result)` instead.

### 3. Layout for real terminals

- Every `render(width)` line must be `<= width` **visually**. Use `visibleWidth`, `truncateToWidth`, `wrapTextWithAnsi`, and `sliceByColumn` from `@earendil-works/pi-tui`; never `str.length`, `padEnd`, or plain `slice` on styled text.
- Reapply styles after truncation or wrapping. Build inner content to the content width, then apply borders/padding with `visibleWidth`.
- Prefer vertical stacks and a single scrolling list over dense side-by-side columns. Side columns collapse badly on narrow terminals; use responsive width thresholds.
- Budget rows explicitly for dialogs: title, divider, list, notice/status, footer. If it overflows, shrink the list window, not the controls.
- Wide characters (CJK, emoji) and combining marks count differently from code points; rely on the helper functions.
- Write tests for width safety at 40, 80, and 120 columns when a component has non-trivial layout math.

### 4. Keyboard and hints

- Use `matchesKey(data, Key.up)` and friends for component-local navigation.
- For configurable app/editor actions, use the injected `KeybindingsManager` (`keybindings.matches(data, "tui.select.up")`) and build hints from `keybindings.getKeys("tui.select.confirm")` rather than hardcoding keys.
- Tool, message, and entry render contexts provide `keyHint(action, description)` / `keyText(action)`; use those host-provided helpers instead of importing the standalone versions, which may resolve to another copy of pi-coding-agent.
- `keyHint(action, description)` accepts a real `Keybinding` id only. For arbitrary custom keys use `rawKeyHint(rawKey, description)` or render the key text with `theme.fg("dim", ...)`.
- Display shortcut labels as `Cmd+...` on macOS rather than `Super+...`; users recognize `Cmd` immediately.
- Provide a visible hint row for navigation, confirm, cancel, and any sub-mode. Do not trap the user with no escape.
- When an extension lets users edit shortcuts, validate the proposed key against built-in and other extension bindings before saving, and show a one-line conflict warning naming the conflicting action.
- Handle `wantsKeyRelease` only when you actually need release events; otherwise ignore them.

### 5. Focus and input

- A component that displays a text cursor must implement `Focusable` (`focused: boolean`) and place `CURSOR_MARKER` immediately before the cursor cell; wrap the cursor cell with `renderFakeCursor()`.
- Containers wrapping an `Input`, `Editor`, or any focusable child must propagate `focused` to that child for IME and cursor behavior.
- Overlay components receive keyboard focus by default through `ctx.ui.custom`; do not manually capture the terminal.
- Mouse: fullscreen UIs receive mouse events; regular UIs leave them to the terminal. Never rely on mouse for essential actions.

### 6. Theme

- Use the passed `theme`: `theme.fg(token, text)`, `theme.bg(token, text)`, `theme.bold(text)`, `theme.style(text, { fg, bg, bold })`, `theme.colors`, and `theme.appearance`.
- Use semantic tokens, not hardcoded 256-color numbers or raw ANSI escapes. Good defaults: `accent`, `muted`, `dim`, `border`, `success`, `warning`, `error`, `selectedBg`, `toolPendingBg`, `toolSuccessBg`, `toolErrorBg`, `text`.
- For Markdown use `getMarkdownTheme()`; for lists use `getSelectListTheme()` or `getSettingsListTheme()`.
- Recompute derived styles in `invalidate()` when the theme changes; do not cache colored strings across width/theme changes without a version key.

### 7. State, caching, and cleanup

- Cache rendered lines by `(width, version)` when rendering is expensive; invalidate on data, theme, or width changes.
- Treat rendered lines as read-only. If extending another component, copy its output before modifying: `[...super.render(width)]`.
- Stop timers, intervals, subscriptions, and loaders in `dispose()` or when the dialog resolves. No background work after `done()`.
- Do not mutate props or shared items while a child list is rendering; update state, bump `version`, call `tui.requestRender()`.

### 8. Blocked status and completion

- While a custom dialog waits for a decision, pass `blocked: { kind: "question", message: "<short title>" }` (or `permission` / `auth` where appropriate) to `ctx.ui.custom`.
- Resolve exactly once through `done(result)`; on cancel resolve `undefined`/`null` consistently with the command.
- Do not reuse a disposed `OverlayHandle`; with `ctx.ui.custom` overlays, let the factory's `done` close the dialog.

### 9. Verify live

- Render in a real Pi TUI at a narrow width (40-60 columns), normal (80), and wide (120+). Check CJK/emoji, long paths, empty lists, and very long lists.
- Exercise every key path: arrows, page keys, enter, escape, filter typing, edit sub-mode, cancel, confirm. Confirm the transcript or editor returns to a usable state afterward.
- If a TUI is running in a terminal multiplexer such as Rex, drive it there and capture the pane output rather than trusting unit renders alone.
- Use `PI_TUI_WRITE_LOG` when raw ANSI output needs inspection. Check one light and one dark theme if the component has custom colors.
- Run typecheck/tests for the extension repo after changes.

## Common Rationalizations

- "The terminal is probably wide enough." It is not; clip every line and test narrow widths.
- "I'll hardcode a nice color." Theme changes and light backgrounds break it; use tokens.
- "The dialog is simple, I don't need blocked status." Without it, Pi reports the agent as thinking while it waits.
- "I'll add a timer and clean it up later." Dispose it before calling `done()`.
- "I'll use `slice`/`padEnd` for layout." Styled strings and wide characters break; use pi-tui width helpers.
- "The overlay will scroll the footer." Overlays clip at `maxHeight`; budget rows yourself.
- "Inline and popup are just visual preference." The choice follows the flow: linear/conversation-tied = inline, browsing/all-up-front = popup.

## Red Flags

- Raw ANSI escapes or hardcoded 256-color codes in extension render code.
- `str.length`, `padEnd`, `slice`, or regex ANSI stripping to compute layout.
- `render()` returning lines wider than `width`.
- A popup whose footer or confirm controls disappear on short terminals.
- `Input`/`Editor` without `Focusable`/cursor marker handling.
- Timers or subscriptions without cleanup after `done()`.
- No visible keyboard hints or no escape path.
- `keyHint()` called with a custom string that is not a `Keybinding`, or imported standalone when the render context provides a host `keyHint`.
- Success/error/fatal states shown only by color, without text.
- Dialog mode chosen by habit rather than by linear-vs-browse flow.

## Verification

- [ ] Chosen surface matches the delivery table; dialog is inline or popup per the taxonomy.
- [ ] Every rendered line fits `width` at 40/80/120 columns.
- [ ] All keys work and a hint row shows navigation/confirm/cancel.
- [ ] Overlay/list rows are budgeted so footer stays visible.
- [ ] Focus, cursor marker, and theme tokens follow current APIs.
- [ ] Caches invalidate on width/theme/version; timers/listeners cleaned up.
- [ ] `blocked` status and single `done()` resolution are correct.
- [ ] Live TUI check passed (or clearly reported as not run).

## References

- `references/examples.md`: working snippets for dialog frames, inline and popup dialogs, fuzzy browse lists, widgets, progress, tables, tool renderers, footers, and render helpers, using current `@earendil-works/*` APIs.
