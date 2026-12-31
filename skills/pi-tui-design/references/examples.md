# Pi TUI Examples

Working patterns for extensions using `@earendil-works/pi-tui` and `@earendil-works/pi-coding-agent`. Each example is self-contained enough to adapt. Keep `render(width)` lines within `width` and clean up timers/listeners.

## 1. Shared dialog helpers

These mirror the dialog contract used in `pi-magus/lib/dialog.ts`: inline dialogs for linear or conversation-tied flows, popups for browsing or showing everything up front.

```ts
import type { ExtensionContext, Theme } from "@earendil-works/pi-coding-agent";
import type {
	Component,
	KeybindingsManager,
	OverlayOptions,
	ProgramStatus,
	TUI,
} from "@earendil-works/pi-tui";
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";

type DialogBlocked = { kind: NonNullable<ProgramStatus["kind"]>; message: string };
type DialogFactory<T> = (
	tui: TUI,
	theme: Theme,
	keybindings: KeybindingsManager,
	done: (result: T) => void,
) => (Component & { dispose?(): void }) | Promise<Component & { dispose?(): void }>;

export const POPUP_OVERLAY: OverlayOptions = {
	anchor: "center",
	width: "80%",
	maxHeight: "80%",
	margin: 1,
};

/** Rows available to an overlay after its maxHeight + margin clamp. */
export function popupMaxLines(tui: TUI, options: OverlayOptions = POPUP_OVERLAY): number {
	const rows = tui.terminal.rows;
	const height = options.maxHeight;
	const cap =
		typeof height === "number"
			? height
			: typeof height === "string" && height.endsWith("%")
				? Math.floor((rows * parseFloat(height)) / 100)
				: rows;
	const margin = options.margin;
	const top = typeof margin === "number" ? margin : (margin?.top ?? 0);
	const bottom = typeof margin === "number" ? margin : (margin?.bottom ?? 0);
	return Math.max(1, Math.min(cap, rows - top - bottom));
}

export function dialogFrame(theme: Pick<Theme, "fg">, width: number) {
	const safeWidth = Math.max(8, width);
	const innerWidth = safeWidth - 2;
	const edge = theme.fg("borderAccent", "│");
	const rule = (left: string, right: string) =>
		theme.fg("borderAccent", left + "─".repeat(Math.max(0, innerWidth)) + right);

	const row = (content = "", indent = 0): string => {
		const prefix = " ".repeat(1 + indent);
		const available = Math.max(0, innerWidth - visibleWidth(prefix) - 1);
		const text = truncateToWidth(content, available, "…");
		const rightPad = " ".repeat(Math.max(0, innerWidth - visibleWidth(prefix) - visibleWidth(text)));
		return `${edge}${prefix}${text}${rightPad}${edge}`;
	};

	return {
		width: safeWidth,
		innerWidth,
		contentWidth: Math.max(1, safeWidth - 4),
		edge,
		row,
		top: () => rule("╭", "╮"),
		divider: () => rule("├", "┤"),
		bottom: () => rule("╰", "╯"),
		blank: () => row(),
	};
}

export function inlineDialog<T>(
	ctx: ExtensionContext,
	factory: DialogFactory<T>,
	blocked?: DialogBlocked,
): Promise<T> {
	return ctx.ui.custom<T>(factory, blocked ? { blocked } : undefined);
}

export function popupDialog<T>(
	ctx: ExtensionContext,
	factory: DialogFactory<T>,
	options?: { blocked?: DialogBlocked; overlayOptions?: OverlayOptions },
): Promise<T> {
	return ctx.ui.custom<T>(factory, {
		overlay: true,
		overlayOptions: options?.overlayOptions ?? POPUP_OVERLAY,
		...(options?.blocked ? { blocked: options.blocked } : {}),
	});
}
```

## 2. Inline dialog: linear selection

`ctx.ui.custom` without `overlay` keeps the transcript visible above and replaces the composer area. Use built-in `ctx.ui.select` when the default styling is enough; use this shape when you need a custom frame or flow.

```ts
import { getSelectListTheme } from "@earendil-works/pi-coding-agent";
import { SelectList } from "@earendil-works/pi-tui";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
	pi.registerCommand("pick-mode", {
		description: "Choose a mode",
		handler: async (_args, ctx) => {
			const choice = await inlineDialog<string | undefined>(
				ctx,
				(tui, theme, keybindings, done) => {
					const list = new SelectList(
						[
							{ value: "fast", label: "Fast", description: "Lower latency, fewer checks" },
							{ value: "balanced", label: "Balanced", description: "Default behavior" },
							{ value: "strict", label: "Strict", description: "More validation" },
						],
						5,
						getSelectListTheme(),
					);
					list.onSelect = (item) => done(item.value);
					list.onCancel = () => done(undefined);

					return {
						render(width: number) {
							const f = dialogFrame(theme, width);
							const confirm = keybindings.getKeys("tui.select.confirm").join("/") || "enter";
							const cancel = keybindings.getKeys("tui.select.cancel").join("/") || "esc";
							return [
								f.top(),
								f.row(theme.fg("accent", "Choose a mode")),
								f.divider(),
								...list.render(f.contentWidth).map((line) => f.row(line)),
								f.divider(),
								f.row(theme.fg("dim", `↑↓ move · ${confirm} select · ${cancel} cancel`)),
								f.bottom(),
							];
						},
						handleInput(data: string) {
							list.handleInput(data);
							tui.requestRender();
						},
						invalidate() {
							list.invalidate();
						},
					};
				},
				{ kind: "question", message: "Choose a mode" },
			);
			if (choice) ctx.ui.notify(`Selected ${choice}`, "info");
		},
	});
}
```

## 3. Inline dialog: text input with focus propagation

A custom component that renders an `Input` must implement `Focusable` and propagate `focused` to the child so IME and the fake cursor land in the right cell.

```ts
import type { Focusable } from "@earendil-works/pi-tui";
import { Input } from "@earendil-works/pi-tui";

class InlineTextDialog implements Focusable {
	focused = false;
	private input: Input;

	constructor(
		private tui: TUI,
		private theme: Theme,
		private title: string,
		private placeholder: string,
		private done: (value: string | undefined) => void,
	) {
		this.input = new Input({ prompt: "> ", placeholder: this.placeholder });
		this.input.onSubmit = (value) => this.done(value.trim() || undefined);
		this.input.onEscape = () => this.done(undefined);
	}

	handleInput(data: string) {
		this.input.handleInput(data);
		this.tui.requestRender();
	}

	invalidate() {
		this.input.invalidate();
	}

	render(width: number) {
		this.input.focused = this.focused;
		const f = dialogFrame(this.theme, width);
		const inputLine = truncateToWidth(this.input.render(f.contentWidth)[0] ?? "", f.contentWidth, "…");
		return [
			f.top(),
			f.row(this.theme.fg("accent", this.title)),
			f.divider(),
			f.row(inputLine),
			f.divider(),
			f.row(this.theme.fg("dim", "enter save · esc cancel")),
			f.bottom(),
		];
	}
}

// Usage:
// const name = await inlineDialog<string | undefined>(ctx, (tui, theme, _kb, done) =>
//   new InlineTextDialog(tui, theme, "Project name", "my-project", done));
```

Built-in `Input` already handles `CURSOR_MARKER` and fake-cursor rendering internally. If you build a custom editable component from scratch, place `CURSOR_MARKER` immediately before the cursor cell and wrap that cell with `renderFakeCursor()`.

## 4. Popup: browsable legend with edit sub-mode and conflict check

Use `overlay: true` for browsing lists or all-up-front legends. Budget rows from `popupMaxLines()` so controls never fall below the overlay clip line. Use `blocked` while the popup waits.

```ts
import type { ExtensionAPI, ExtensionContext, Theme } from "@earendil-works/pi-coding-agent";
import {
	Input,
	Key,
	matchesKey,
	truncateToWidth,
	visibleWidth,
	type KeybindingsManager,
	type TUI,
} from "@earendil-works/pi-tui";
// Also import POPUP_OVERLAY, dialogFrame, popupDialog from section 1.

type Entry = { id: string; keys: string; label: string };

function formatKey(raw: string): string {
	return raw
		.split("+")
		.map((part) => {
			if (part === "super" || part === "cmd") return "Cmd";
			if (part.length === 1) return part.toUpperCase();
			return part[0].toUpperCase() + part.slice(1);
		})
		.join("+");
}

function normalizeKey(raw: string): string {
	const modifiers = new Set<string>();
	const keys: string[] = [];
	for (const part of raw.toLowerCase().split("+").map((value) => value.trim()).filter(Boolean)) {
		const modifier =
			part === "control"
				? "ctrl"
				: part === "option"
					? "alt"
					: part === "super" || part === "command" || part === "meta"
						? "cmd"
						: part;
		if (modifier === "ctrl" || modifier === "alt" || modifier === "shift" || modifier === "cmd") {
			modifiers.add(modifier);
		} else {
			keys.push(part);
		}
	}
	return [...["ctrl", "alt", "shift", "cmd"].filter((modifier) => modifiers.has(modifier)), ...keys].join("+");
}

export function shortcutDialog(
	ctx: ExtensionContext,
	entries: Entry[],
	options: {
		builtins: Record<string, string>;
		onSave: (next: Entry[]) => void;
	},
): Promise<void> {
	const initial = entries.map((entry) => ({ ...entry }));

	return popupDialog<void>(ctx, (tui, theme, keybindings, done) => {
		const rows = initial;
		const draft = new Input({ prompt: "key: " });
		let selected = 0;
		let editing = false;
		let notice = "";

		const conflictFor = (raw: string, id: string): string | undefined => {
			const normalized = normalizeKey(raw);
			const builtin = Object.entries(options.builtins).find(
				([keys]) => normalizeKey(keys) === normalized,
			)?.[1];
			if (builtin !== undefined) return `built-in action ${builtin}`;
			const other = rows.find((row) => row.id !== id && normalizeKey(row.keys) === normalized);
			return other ? other.label : undefined;
		};

		draft.onEscape = () => {
			editing = false;
			notice = "";
			tui.requestRender();
		};
		draft.onSubmit = (raw) => {
			const next = raw.trim();
			if (!next) {
				notice = "Key cannot be empty";
				tui.requestRender();
				return;
			}
			const conflict = conflictFor(next, rows[selected].id);
			if (conflict) {
				notice = `${formatKey(next)} conflicts with ${conflict}`;
				tui.requestRender();
				return;
			}
			rows[selected] = { ...rows[selected], keys: next };
			options.onSave(rows.map((row) => ({ ...row })));
			editing = false;
			notice = "Saved";
			tui.requestRender();
		};

		return {
			render(width: number) {
				const f = dialogFrame(theme, width);
				const budget = popupMaxLines(tui, POPUP_OVERLAY);
				const compact = budget < 8;
				// normal layout fixed rows: top, title, divider, divider, status, footer, bottom
				const visibleRows = Math.max(0, budget - (compact ? 4 : 7));
				const start =
					visibleRows > 0
						? Math.max(0, Math.min(selected - Math.floor(visibleRows / 2), rows.length - visibleRows))
						: 0;
				const window = visibleRows > 0 ? rows.slice(start, start + visibleRows) : [];
				const listLines = window.map((row, offset) => {
					const index = start + offset;
					const marker = index === selected ? "→ " : "  ";
					const keys = truncateToWidth(formatKey(row.keys), 18, "…");
					const keysWidth = Math.max(18, visibleWidth(keys));
					const line = `${marker}${keys}${" ".repeat(keysWidth - visibleWidth(keys))}  ${row.label}`;
					return f.row(index === selected ? theme.fg("accent", line) : line);
				});
				const listSection =
					visibleRows > 0
						? listLines.length
							? listLines
							: [f.row(theme.fg("dim", "No entries"))]
						: [];
				draft.focused = editing;
				const status = editing
					? truncateToWidth(draft.render(f.contentWidth)[0] ?? "", f.contentWidth, "…")
					: theme.fg(
							notice ? "warning" : "dim",
							notice || (rows.length > 0 ? `${selected + 1}/${rows.length}` : "0/0"),
						);
				const footer = editing
					? "enter save · esc cancel"
					: `↑↓ move · enter edit · ${keybindings.getKeys("tui.select.cancel").join("/") || "esc"} close`;

				if (budget < 4) {
					return [f.row(status), f.row(theme.fg("dim", footer))].slice(0, budget);
				}
				if (compact) {
					return [f.top(), ...listSection, f.row(status), f.row(theme.fg("dim", footer)), f.bottom()];
				}
				return [
					f.top(),
					f.row(theme.fg("accent", "Shortcuts")),
					f.divider(),
					...listSection,
					f.divider(),
					f.row(status),
					f.row(theme.fg("dim", footer)),
					f.bottom(),
				];
			},
			handleInput(data: string) {
				if (editing) {
					draft.handleInput(data);
					tui.requestRender();
					return;
				}
				if (rows.length === 0) {
					if (matchesKey(data, Key.escape)) done(undefined);
					return;
				}
				if (matchesKey(data, Key.up) || data === "k") {
					selected = (selected - 1 + rows.length) % rows.length;
				} else if (matchesKey(data, Key.down) || data === "j") {
					selected = (selected + 1) % rows.length;
				} else if (matchesKey(data, Key.enter)) {
					editing = true;
					notice = "";
					draft.setValue(rows[selected].keys);
				} else if (matchesKey(data, Key.escape)) {
					done(undefined);
					return;
				}
				tui.requestRender();
			},
			invalidate() {
				draft.invalidate();
			},
		};
	}, { blocked: { kind: "question", message: "Shortcuts" } });
}
```

Note the row budget: the normal layout emits `7 + visibleRows` lines at most, and below 8 rows it switches to compact chrome with status and footer kept in budget. During edit mode, keep the warning one line and don't add additional chrome. `formatKey()` displays `Cmd` instead of `Super`; `conflictFor()` normalizes modifier order/aliases and checks both built-in actions and the dialog's own entries before saving.

For fuzzy filtering, use `fuzzyFilter` from `@earendil-works/pi-tui`:

```ts
import { fuzzyFilter } from "@earendil-works/pi-tui";

const filtered = fuzzyFilter(rows, query, (row) => `${row.keys} ${row.label}`);
```

## 5. Persistent widget with refresh

Prefer `ctx.ui.setStatus("key", "text")` for one short value. Use `setWidget` for a compact multi-line panel; clean up timers in `dispose()`.

```ts
import type { ExtensionAPI, Theme } from "@earendil-works/pi-coding-agent";
import type { Component, TUI } from "@earendil-works/pi-tui";
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";

class HealthWidget implements Component {
	private timer: ReturnType<typeof setInterval>;
	private frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
	private tick = 0;

	constructor(private tui: TUI, private theme: Theme) {
		this.timer = setInterval(() => {
			this.tick++;
			this.tui.requestRender();
		}, 150);
	}

	dispose() {
		clearInterval(this.timer);
	}

	invalidate() {
		this.tick++;
	}

	render(width: number) {
		const spin = this.theme.fg("accent", this.frames[this.tick % this.frames.length]);
		const label = this.theme.fg("dim", "health");
		const line = truncateToWidth(`${spin} ${label} ${this.theme.fg("text", "ok")}`, width, "…");
		const pad = " ".repeat(Math.max(0, width - visibleWidth(line)));
		return [this.theme.bg("toolPendingBg", `${line}${pad}`)];
	}
}

export default function (pi: ExtensionAPI) {
	pi.registerCommand("health", {
		description: "Show health widget",
		handler: async (_args, ctx) => {
			ctx.ui.setWidget("health", (tui, theme) => new HealthWidget(tui, theme));
		},
	});
}
```

Call `ctx.ui.setWidget("health", undefined)` to clear it.

## 6. Progress tracker with cleanup and versioned cache

Cache expensive renders by width/version, rebuild themed strings on invalidate, and always stop the timer.

```ts
class ProgressWidget implements Component {
	private timer: ReturnType<typeof setInterval>;
	private cache: { width: number; version: number; lines: string[] } | null = null;
	private version = 0;
	private completed = 0;

	constructor(
		private tui: TUI,
		private theme: Theme,
		private total: number,
		private label: string,
	) {
		this.timer = setInterval(() => {
			this.tui.requestRender();
		}, 100);
	}

	dispose() {
		clearInterval(this.timer);
	}

	invalidate() {
		this.version++;
	}

	update(done: number) {
		this.completed = Math.max(0, Math.min(this.total, done));
		this.version++;
		if (this.completed >= this.total) this.dispose();
		this.tui.requestRender();
	}

	render(width: number) {
		if (this.cache && this.cache.width === width && this.cache.version === this.version) {
			return this.cache.lines;
		}
		const inner = Math.max(1, Math.min(width - 2, 28));
		const filled = Math.max(
			0,
			Math.min(inner, Math.round((this.completed / Math.max(1, this.total)) * inner)),
		);
		const bar =
			this.theme.fg("accent", "█".repeat(filled)) +
			this.theme.fg("dim", "░".repeat(inner - filled));
		const line = `${this.theme.fg("text", this.label)} ${bar}`;
		const clipped = truncateToWidth(line, width, "…");
		const lines = [clipped + " ".repeat(Math.max(0, width - visibleWidth(clipped)))];
		this.cache = { width, version: this.version, lines };
		return lines;
	}
}
```

For a cancellable async loader, use `CancellableLoader` from `@earendil-works/pi-tui` (or `BorderedLoader` from pi-coding-agent) and abort your work from `loader.onAbort`.

## 7. Data table with width-safe columns

Do not slice padded strings or use `padEnd` on styled text. Truncate each cell to its column width, then pad by `visibleWidth`.

```ts
function padCell(text: string, width: number, align: "left" | "right" = "left"): string {
	const clipped = truncateToWidth(text, width, "…");
	const gap = " ".repeat(Math.max(0, width - visibleWidth(clipped)));
	return align === "right" ? gap + clipped : clipped + gap;
}

function renderTable(
	headers: string[],
	rows: string[][],
	width: number,
	theme: Theme,
): string[] {
	const columns = headers.length;
	if (columns === 0) return [];
	const separatorWidth = 3;
	const colWidth = Math.max(6, Math.floor((width - separatorWidth * (columns - 1)) / columns));
	const divider = theme.fg("border", " │ ");
	const tableWidth = columns * colWidth + separatorWidth * (columns - 1);

	const headerLine = headers
		.map((cell) => theme.bold(padCell(theme.fg("muted", cell), colWidth)))
		.join(divider);
	const rule = theme.fg("border", "─".repeat(Math.min(width, tableWidth)));

	const lines = [truncateToWidth(headerLine, width, "…"), rule];
	for (const row of rows) {
		const cells = Array.from({ length: columns }, (_, index) =>
			padCell(row[index] ?? "", colWidth),
		);
		lines.push(truncateToWidth(cells.join(divider), width, "…"));
	}
	return lines;
}
```

If the table has more columns than fit at 40 columns, drop low-priority columns or stack key/value pairs instead of shrinking cells below 6 columns.

## 8. Tool renderer

Use `renderCall`/`renderResult` returning a `Component` (usually `Text`). Use the context's `keyHint` instead of importing `keyHint`.

```ts
import { Text } from "@earendil-works/pi-tui";
import { Type } from "typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
	pi.registerTool({
		name: "lookup",
		description: "Look up a value",
		parameters: Type.Object({ query: Type.String() }),
		async execute(_id, params) {
			return { content: [{ type: "text", text: `result for ${params.query}` }], details: {} };
		},
		renderCall(args, theme) {
			return new Text(
				theme.fg("toolTitle", theme.bold("lookup ")) + theme.fg("accent", args.query),
				0,
				0,
			);
		},
		renderResult(result, options, theme, context) {
			if (options.isPartial) {
				return new Text(theme.fg("dim", "searching…"), 0, 0);
			}
			const text = result.content
				.filter((part) => part.type === "text")
				.map((part) => part.text)
				.join("\n");
			const hint = context.keyHint("app.tools.expand", "expand");
			const body = text + "\n" + theme.fg("dim", hint);
			return new Text(theme.fg(options.isError ? "error" : "text", body), 0, 0);
		},
	});
}
```

When result text may contain wide characters or exceed the width, return a small custom `Component` that uses `wrapTextWithAnsi(text, width)` and clips each line with `truncateToWidth`.

## 9. Footer and status

For one short piece of information, use `ctx.ui.setStatus("key", "text")`: it leaves the built-in footer intact. Replacing the footer hides built-in model/context segments, so include what you still need and unsubscribe in `dispose()`.

```ts
ctx.ui.setFooter((tui, theme, footerData) => {
	const unsubscribe = footerData.onBranchChange(() => tui.requestRender());
	return {
		dispose() {
			unsubscribe();
		},
		render(width: number) {
			const branch = footerData.getGitBranch() ?? "";
			const statuses = [...footerData.getExtensionStatuses().values()];
			const parts = [theme.fg("accent", branch), ...statuses.map((s) => theme.fg("dim", s))].filter(Boolean);
			return [truncateToWidth(parts.join(theme.fg("border", " · ")), width, "…")];
		},
	};
});
```

## 10. Render helper library

Small helpers that keep layout readable and width-safe.

```ts
import type { Theme } from "@earendil-works/pi-coding-agent";
import { sliceByColumn, truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";

export function pad(text: string, width: number, align: "left" | "right" = "left"): string {
	const clipped = truncateToWidth(text, width, "…");
	const gap = " ".repeat(Math.max(0, width - visibleWidth(clipped)));
	return align === "right" ? gap + clipped : clipped + gap;
}

export function keyValueRow(label: string, value: string, width: number, theme: Theme): string {
	const labelWidth = Math.min(18, Math.max(10, Math.floor(width / 4)));
	const left = theme.fg("muted", pad(label, labelWidth));
	const right = pad(value, Math.max(1, width - labelWidth - 3));
	return truncateToWidth(`${left} ${theme.fg("border", "│")} ${right}`, width, "…");
}

export function renderHeader(title: string, width: number, theme: Theme): string[] {
	const line = truncateToWidth(theme.fg("accent", theme.bold(title)), width, "…");
	return [pad(line, width), theme.fg("border", "─".repeat(width))];
}

export function renderFooter(hints: string, width: number, theme: Theme): string {
	return theme.fg("dim", truncateToWidth(hints, width, "…"));
}

export function formatPath(path: string, maxWidth: number): string {
	const width = visibleWidth(path);
	if (width <= maxWidth) return path;
	if (maxWidth <= 1) return "…";
	const tailWidth = maxWidth - 1;
	const tail = sliceByColumn(path, Math.max(0, width - tailWidth), tailWidth, true);
	return "…" + tail;
}

export function formatScrollInfo(index: number, total: number): string {
	return total > 0 ? `${index + 1}/${total}` : "0/0";
}
```

`fuzzyFilter` is already exported by `@earendil-works/pi-tui`; use it instead of hand-rolling scoring, and always measure styled keys/values with `visibleWidth` before padding.
