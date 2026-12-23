---
description: "Survey: scope a large multi-repo effort into its first startable slice"
argument-hint: "[effort or ask]"
---
Gate first: if this work fits in a single repo and can be discussed and implemented
directly, stop and say to use `/discuss` instead; do not survey.

Otherwise invoke the `survey-slice` skill: build or revise the living
`docs/<effort>.md` (assumption set, current slice, settled so far), slice out the
one startable thin vertical slice, then stop and tell the user to run `/discuss`
on that slice; do not chain into `/discuss` yourself.

Do not implement.

The effort: $@
