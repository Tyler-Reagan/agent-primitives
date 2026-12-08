# Rule template

Fill every `{{…}}`. Values come from `harnesses.md`. Cursor's `.mdc` file also starts with the
front matter in the second block; no other harness gets front matter. Keep the filled rule at 25
lines or fewer.

```markdown
<!-- agent-primitives:begin -->
# agent-primitives · written by setup-agent-primitives on {{YYYY-MM-DD}}
harness: {{harness}}
repo: ~/Projects/agent-primitives
Skills from agent-primitives name capabilities. In this harness each one means:
- ask-user: {{ask-user}}
- explore-readonly: {{explore-readonly}}
- fresh-builder: {{fresh-builder}}
- plan-mode: {{plan-mode}}
- plan-dir: {{plan-dir}}
- pages-dir: {{pages-dir}}
- show-page: {{show-page}}
- review: {{review}}
- goal-loop: {{goal-loop}}
- session-title: {{session-title}}
models: reserved, unset; skills use the session's model
<!-- agent-primitives:end -->
```

Cursor only, above the block:

```markdown
---
description: agent-primitives capability map for this harness
alwaysApply: true
---
```
