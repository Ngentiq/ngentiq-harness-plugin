<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Lint setup result layout

Step 6 prints the result in this layout:

```
Lint setup

| Folder | Source found | Entry | Note |
|--------|--------------|-------|------|
| {folder} | {file, or "none"} | {entry} | {note} |

Output of the check
{the lines of the validation program}

Next, /nq-lint-standards runs the gate.
Dry run: nothing was written.
```

## Values

| Placeholder | Value |
|-------------|-------|
| `{folder}` | A folder from Step 1. The project root shows as `project root`. |
| `{file}` | The file that gave the folder's lint command, such as `package.json` or `packages/api/Makefile` |
| `{entry}` | `{name} added`, `{name} kept`, `would add {name}` in a dry run, or `none` |
| `{name}` | The entry name from Step 3 |
| `{note}` | Each note of the folder and each reported command as `` `{command}`: {reason} ``, joined by commas, or `none` |
| `{command}` | A command that Step 2 reported and did not take |
| `{reason}` | `fixes files`, `no folder form` or `not one simple command` |

A note of a folder is `no such folder`, `no lint command` or `name in use`.

## Sections to leave out

- Leave out the Output of the check section unless Step 5 ended with `Verdict: ERROR`.
- Leave out the `Next` line unless the verdict is `PASS` and the run is not a dry run.
- Leave out the dry-run line without `--dry-run`.

The verdict line ends the output.
