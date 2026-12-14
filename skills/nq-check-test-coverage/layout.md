<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Coverage report layout

Step 3 prints the report in this layout:

```
Coverage results

- Source: {source}
- Command: `{command}`
- Status: {status}
- Exit: {exit code, or "none"}
- Lines: {line count, or "none"}

Output of the coverage command

{the last 20 lines of the output}
```

## Values

| Placeholder | Value |
|-------------|-------|
| `{source}` | The file that named the coverage command, such as `CLAUDE.md` or `package.json` |
| `{command}` | The coverage command exactly as Step 2 ran it |
| `{status}` | `pass`, `fail`, `run denied`, `timed out` or `could not start` |
| `{exit code}` | The exit code of the run. A run that never reached an exit shows `none`. |
| `{line count}` | The number of lines in the combined output of the run. A run that never reached an exit shows `none`. |

## Sections to leave out

- Leave out the Output of the coverage command section when the status is `run denied`, `timed out` or `could not start`.

The verdict line ends the output. Only the line `The report was not saved.` may come between the report and the verdict line.
