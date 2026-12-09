// Registers skills/* as skills and .opencode/commands/* as commands.
import { Plugin, Skill } from "@opencode/plugin"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = fileURLToPath(new URL("..", import.meta.url))

type Doc = { fields: Record<string, string>; body: string }

function unquote(value: string): string {
  const v = value.trim()
  if (v.length >= 2 && v.startsWith('"') && v.endsWith('"')) return JSON.parse(v)
  if (v.length >= 2 && v.startsWith("'") && v.endsWith("'")) return v.slice(1, -1).replaceAll("''", "'")
  return v
}

// The front matter this repo writes: top-level scalars, folded or literal blocks, and one level of
// nesting (metadata), kept as "metadata.<key>". Comment lines (the generated commands' header) match
// no key and are skipped.
function parse(text: string): Doc {
  const lines = text.split(/\r?\n/)
  const fields: Record<string, string> = {}
  if (lines[0] !== "---") return { fields, body: text }
  const end = lines.indexOf("---", 1)
  if (end < 0) return { fields, body: text }
  let parent = ""
  let block = ""
  for (const line of lines.slice(1, end)) {
    const indented = /^\s/.test(line)
    if (block && (indented || line.trim() === "")) {
      fields[block] = fields[block] ? `${fields[block]} ${line.trim()}` : line.trim()
      continue
    }
    block = ""
    const m = line.match(/^(\s*)([A-Za-z0-9_\/-]+):\s*(.*)$/)
    if (!m) continue
    const key = m[1] ? `${parent}.${m[2]}` : m[2]
    if (!m[1]) parent = m[2]
    if (/^[>|][+-]?$/.test(m[3])) {
      block = key
      fields[key] = ""
    } else if (m[3] !== "") fields[key] = unquote(m[3])
  }
  return { fields, body: lines.slice(end + 1).join("\n").replace(/^\n+/, "") }
}

function read(path: string): Doc {
  return parse(readFileSync(path, "utf8"))
}

function skills() {
  const dir = join(ROOT, "skills")
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(dir, entry.name, "SKILL.md")))
    .map((entry) => {
      const path = join(dir, entry.name, "SKILL.md")
      const { fields, body } = read(path)
      const optOut =
        fields["disable-model-invocation"] === "true" || fields["metadata.opencode/autoinvoke"] === "false"
      return {
        id: Skill.ID.make(fields.name || entry.name),
        name: Skill.Name.make(fields.name || entry.name),
        description: fields.description ?? "",
        path: Skill.Info.fields.path.make(path),
        content: body,
        ...(optOut ? { autoinvoke: false } : {}),
      }
    })
}

function commands() {
  const dir = join(ROOT, ".opencode", "commands")
  return readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const { fields, body } = read(join(dir, file))
      return { name: file.slice(0, -3), description: fields.description, agent: fields.agent, template: body }
    })
}

export default Plugin.define({
  id: "agent-primitives",
  async setup(ctx) {
    const found = skills()
    await ctx.skill.transform((editor) => {
      for (const skill of found) editor.add(skill)
    })

    const defined = commands()
    await ctx.command.transform((editor) => {
      for (const command of defined) {
        editor.add({
          name: command.name,
          description: command.description,
          execute: async ({ sessionID, prompt, delivery }) => {
            // Commands carry no agent field; switching first keeps /spec and /plan in the Plan agent.
            if (command.agent) await ctx.session.switchAgent({ sessionID, agent: command.agent })
            const text = command.template.replaceAll("$ARGUMENTS", prompt.text.trim())
            await ctx.session.prompt({ ...prompt, sessionID, text, delivery })
          },
        })
      }
    })
  },
})
