---
description: Remove AI code slop
---

Check the diff against $ARGUMENTS (default: the merge-base with the default branch, plus
uncommitted changes), and remove all AI generated slop introduced in this change.

This includes:

- Duplication the change introduced
- Extra comments that a human wouldn't add or is inconsistent with the rest of the file: ones that
  restate the code, narrate the edit ("now we...", "added for..."), or describe the task rather
  than the code. Keep only comments that record a why the code can't show
- Docstrings that only repeat a signature, and banner or section-divider comments
- Extra defensive checks or try/catch blocks that are abnormal for that area of the codebase (especially if called by trusted / validated codepaths)
- Casts to any to get around type issues
- Any other style that is inconsistent with the file
- Unnecessary emoji usage

Report at the end with only a 1-3 sentence summary of what you changed
