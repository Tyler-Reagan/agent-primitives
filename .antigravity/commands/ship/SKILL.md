---
# Generated from commands-source/ship.toml by scripts/sync-commands.sh; edit that file, not this one.
name: ship
description: "Ship: quiz you on the change, then offer a buy-in doc and an ELI5. Arguments: [target]. Only when the user explicitly asks."
disable-model-invocation: true
---

Invoke the `quiz` skill on the change.

Then offer each in one line; the default is skip, and any other reply moves on:

- A buy-in doc to share (`buy-in-doc`): "Say 'buy-in' to make it."
- An ELI5 page (`eli5`): "Say 'eli5' to make it."

Merging and pushing stay the user's call.

The user's arguments: whatever the user typed after /ship
