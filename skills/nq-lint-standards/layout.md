<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Lint result layout

Step 4 prints the result in this layout:

```
Lint results

- Source: {source}
- Folder: {folder, or "project root"}

| Name | Command | Status | Exit | Lines |
|------|---------|--------|------|-------|
| {name} | `{command}` | {status} | {exit code, or "none"} | {line count, or "none"} |

Skipped
| Name | Command | Reason |
|------|---------|--------|
| {name} | `{command}` | {reason} |

Output of failing commands

{name} (exit {exit code})
{the last 20 lines of the output}

Result
- Failing commands: {each name, or "none"}
- Commands not run: {each name with its status, or "none"}
```

## Values

| Placeholder | Value |
|-------------|-------|
| `{source}` | The file that named the commands, such as `CLAUDE.md` or `packages/api/package.json` |
| `{folder}` | The folder from `$ARGUMENTS` |
| `{name}` | The name of the command from Step 1 |
| `{command}` | The command exactly as Step 3 ran it |
| `{status}` | `pass`, `fail`, `run denied`, `timed out` or `could not start` |
| `{exit code}` | The exit code of the run. A command that never reached an exit shows `none`. |
| `{line count}` | The number of lines in the combined output of the run |
| `{reason}` | `fixes files`, `no folder form`, `not one simple command`, `not named` or `later source` |

## Sections to leave out

- Leave out the Skipped table when no command was skipped.
- Leave out the Output of failing commands section when no command has the status `fail`.
- Give each failing command its own `{name} (exit {exit code})` line followed by its output.

The verdict line ends the output. Only the line `The result was not saved.` may come between the Result block and the verdict line.
