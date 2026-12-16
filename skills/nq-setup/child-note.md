<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->
<!-- The notice above belongs to this template file. Leave it out of every file written from it. -->

# Note for a child repository

Step 7 writes the note below at the top of a child repository's `CLAUDE.md` or `AGENTS.md`. The note is every line of the block, from the first marker line to the last marker line. The two marker lines stay exactly as written, so that a later run finds the note.

```markdown
<!-- ngentiq note, first line. nq-setup replaces the lines from here to the last line of the note. -->
This note is for a person who starts a Claude Code session in this folder. The ngentiq harness, a Claude Code plugin, is installed in the folder `{install root}`. A session started there loads its skills. A session started here does not, unless the harness is also installed here.

This note asks nothing of an agent that a session in `{install root}` sent here. Such an agent carries on with its task.
<!-- ngentiq note, last line. -->
```

| Placeholder | Value |
|-------------|-------|
| `{install root}` | The full path of the folder the session started in, which is the project root of the `nq-setup` run |
