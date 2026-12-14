---
name: nq-prd-status
description: Move one product requirements document (PRD) to a new status and rebuild the PRD index, or list the status of every PRD.
when_to_use: Load it to change the status of a PRD or to list the status of every PRD, and use nq-review-prd for a pass or fail check of a PRD before approval.
argument-hint: "[<PRD number | path> <status> [--replacement <PRD number>]] [--repo <folder>]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-prd-status

This skill moves one product requirements document (PRD) to a new status and rebuilds `docs/prd/INDEX.md` from the PRD files. With no argument, the skill prints the status of every PRD and changes no file. A run changes only the `**Status**:` line of the PRD file, the `**Replaced by**:` line that a move to `Superseded` adds under it, and the index.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `<PRD number>` | The number of a PRD, with or without leading zeros, such as `17` or `017`. It selects the PRD in the folder `docs/prd/{NNN}-{slug}/`. |
| `<path>` | The path of a PRD file, such as `docs/prd/017-login-audit/login-audit.md`, or of a PRD folder, such as `docs/prd/017-login-audit/`. |
| `<status>` | The new status, one of `Draft`, `Approved`, `In Progress`, `Implemented` and `Superseded`. Case does not matter, and `in-progress` also selects `In Progress`. |
| `--replacement <PRD number>` | The number of the PRD that replaces this PRD. A move to `Superseded` requires it, and Step 4 records it in the PRD file. |
| `--repo <folder>` | The target repository of the run. With it, read the Target repository section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` and follow it in every step. The default is the install root, which is the folder the session started in. A given path is then relative to the target repository. |

The skill takes `--repo <folder>` out of the arguments first, and the rules below read the rest. With no argument, the skill lists every PRD. Otherwise the first word is a PRD number when it holds digits only, and a path in any other case. The words after the first word, up to `--replacement`, form the status. `{new status}` is that status, written as in the list above.

## Prerequisites

1. The folder `docs/prd/` exists. Otherwise stop and print `ERROR: The folder docs/prd/ does not exist. Run /nq-generate-prd to write the first PRD.` With `--repo <folder>`, the folder is first a git repository, so `git -C <folder> rev-parse --show-toplevel` succeeds. The path that the command prints is `{repo}`, and `docs/prd/` lies under it. When that command fails, stop and print `ERROR: The folder <folder> is not a git repository.`

2. A status follows the PRD number or path. This prerequisite applies when an argument is given. When no status follows, stop and print:

```
ERROR: No status given.

Usage: /nq-prd-status [<PRD number | path> <status> [--replacement <PRD number>]] [--repo <folder>]

Examples:
  /nq-prd-status 016 approved
  /nq-prd-status 003 superseded --replacement 016
  /nq-prd-status
```

3. The status is one of the status values. Otherwise stop and print:

```
ERROR: Unknown status {typed status}. The status values are Draft, Approved, In Progress, Implemented and Superseded.

Usage: /nq-prd-status [<PRD number | path> <status> [--replacement <PRD number>]] [--repo <folder>]

Examples:
  /nq-prd-status 016 in progress
  /nq-prd-status 016 implemented
```

4. A PRD number matches exactly one PRD folder. Pad the number with leading zeros to three digits as `{NNN}`. List the files that match `docs/prd/{NNN}-*/*`. They are the files of each matching folder. With no matching folder, stop and print:

```
ERROR: No PRD folder matches docs/prd/{NNN}-*/.

Usage: /nq-prd-status [<PRD number | path> <status> [--replacement <PRD number>]] [--repo <folder>]

Examples:
  /nq-prd-status 017 approved
```

With several matching folders, stop and print:

```
ERROR: Several PRD folders match docs/prd/{NNN}-*/: {each matching folder}.

Usage: /nq-prd-status <path> <status> [--repo <folder>]

Examples:
  /nq-prd-status docs/prd/017-login-audit/ approved
```

5. A path names a PRD folder `docs/prd/{NNN}-{slug}/` or a PRD file `docs/prd/{NNN}-{slug}/{slug}.md`, and the path exists. `{NNN}` is three digits. A path to a file makes that file the PRD file. A path to a folder makes that folder the PRD folder. When the path does not exist, stop and print:

```
ERROR: The path {path} does not exist.

Usage: /nq-prd-status [<PRD number | path> <status> [--replacement <PRD number>]] [--repo <folder>]

Examples:
  /nq-prd-status docs/prd/017-login-audit/login-audit.md approved
```

When the path has another form, stop and print:

```
ERROR: The path {path} is not of the form docs/prd/{NNN}-{slug}/ or docs/prd/{NNN}-{slug}/{slug}.md.

Usage: /nq-prd-status [<PRD number | path> <status> [--replacement <PRD number>]] [--repo <folder>]

Examples:
  /nq-prd-status docs/prd/017-login-audit/ approved
```

6. The PRD folder holds the PRD file `{slug}.md`, where `{slug}` is the folder's name without its number and the hyphen after it. This prerequisite applies when a PRD number or a folder path selects the PRD. Otherwise stop and print `ERROR: The PRD folder {PRD folder} holds no file {slug}.md.`

7. `--replacement` with a number after it is given exactly when `{new status}` is `Superseded`. When a move to `Superseded` has no `--replacement`, or no number after it, stop and print:

```
ERROR: A move to Superseded needs the number of the replacing PRD.

Usage: /nq-prd-status <PRD number | path> superseded --replacement <PRD number> [--repo <folder>]

Examples:
  /nq-prd-status 003 superseded --replacement 016
```

When another status has `--replacement`, with or without a number, stop and print:

```
ERROR: --replacement applies only to a move to Superseded.

Usage: /nq-prd-status <PRD number | path> <status> [--repo <folder>]

Examples:
  /nq-prd-status 016 approved
```

8. The replacement number matches exactly one PRD folder, and that folder is not the PRD folder. Pad the replacement number with leading zeros to three digits as `{MMM}`. List the files that match `docs/prd/{MMM}-*/*`. They are the files of each matching folder. `{reason}` is `matches no PRD folder`, `matches several PRD folders` or `is the PRD being moved`. When the condition fails, stop and print:

```
ERROR: The replacement PRD {MMM} {reason}.

Usage: /nq-prd-status <PRD number | path> superseded --replacement <PRD number> [--repo <folder>]

Examples:
  /nq-prd-status 003 superseded --replacement 016
```

## Steps

### Step 1: List the status of every PRD

Run this step only with no argument. Stop after it. With an argument, go to Step 2.

Read `${CLAUDE_SKILL_DIR}/index-layout.md` in full. Find every PRD folder and take its row by the rules in `index-layout.md`. Print the rows in this table:

```
## PRD status

| # | Title | Status | Date |
|---|-------|--------|------|
| {row number} | {row title} | {row status} | {row date} |
```

With no PRD folder, print `No PRD folder under docs/prd/.` in place of the table.

Then read `docs/prd/INDEX.md`. The index agrees when its rows under `## All PRDs` equal the printed rows, in the same order. A missing index prints `The index docs/prd/INDEX.md is missing.` An index that disagrees prints `The index docs/prd/INDEX.md disagrees with the PRD files.` After either line, print `Any status move rebuilds the index, a move to the current status included.`

Done when the table or the no-folder line is printed, with the index line when the index is missing or disagrees.

### Step 2: Read the current status

Read the PRD file in full. Take `{PRD title}` from its first-level heading, without the ending `: Product Requirements Document`. A PRD file with no first-level heading has the title `Unknown`. Find the first line that starts with `**Status**:`. The text after it, with spaces trimmed, is `{status text}`.

A PRD file with no such line ends the run. Print `ERROR: {PRD file} has no **Status**: line. No file changed.`

A `{status text}` that matches no status value, with case ignored, ends the run too. Print `ERROR: {PRD file} has the status {status text}, which is not a status value. No file changed.`

`{current status}` is the status value that `{status text}` matches with case ignored, written as in the list of status values.

Done when `{current status}` is one of the status values, or the run has ended.

### Step 3: Check the move

A PRD moves forward only. Every status except `Superseded` can move to `Superseded`, and a superseded PRD never moves again.

| Current status | Allowed new statuses |
|----------------|----------------------|
| Draft | Approved, Superseded |
| Approved | In Progress, Superseded |
| In Progress | Implemented, Superseded |
| Implemented | Superseded |
| Superseded | none |

When `{new status}` equals `{current status}` with case ignored, the PRD file stays unchanged. Skip Step 4 and go to Step 5. Step 5 still rebuilds the index.

Find the row of `{current status}` in the table with case ignored. When the table does not allow the move, stop and print `ERROR: {PRD file} cannot move from {current status} to {new status}. Allowed moves from {current status}: {allowed statuses}. No file changed.` `{allowed statuses}` is the second cell of the current status's row.

Done when the move is allowed, the status is unchanged, or the run has stopped.

### Step 4: Change the status line

Replace the first `**Status**:` line of the PRD file with `**Status**: {new status}` using Edit. For a move to `Superseded`, the same edit adds the line `**Replaced by**: docs/prd/{MMM}-{replacement slug}/` directly under the `**Status**:` line. `{replacement slug}` is the slug of the replacement PRD folder from Prerequisite 8. Change no other line of the PRD file.

A failed edit stops the run. Print `ERROR: {PRD file} could not be edited. No file changed.`

Done when the first `**Status**:` line of the PRD file reads `**Status**: {new status}`, with the `**Replaced by**:` line under it after a move to `Superseded`, or the run has stopped.

### Step 5: Rebuild the index

Read `${CLAUDE_SKILL_DIR}/index-layout.md` in full. Find every PRD folder and take its row by the rules in `index-layout.md`. When `docs/prd/INDEX.md` exists, read it and compare its rows under `## All PRDs` with the new rows. Record each row number that the old index lacks as `added`. Record each row that differs as `changed`, and each old row with no PRD folder as `removed`. A missing index records every row as `added`. Leave the row of the PRD file out of the records, because Step 6 reports that row as the move.

Update `docs/prd/INDEX.md` by the matching case below.

| Case | Action |
|------|--------|
| The index is missing | Write `docs/prd/INDEX.md` in the layout of `index-layout.md` with Write. |
| The index has no `## All PRDs` heading | Append the `## All PRDs` heading and the table of `index-layout.md` with Edit. Keep every other line of the index. |
| The index has the `## All PRDs` heading | Replace the table under `## All PRDs` with the table of `index-layout.md` using Edit. Keep every other line of the index. |

The new table agrees with the PRD files even when the old index was missing, lacked the PRD's row or disagreed with a PRD file.

A failed write or edit stops the run. Print `ERROR: docs/prd/INDEX.md could not be written. {PRD file} has the status {new status}.`

Done when `docs/prd/INDEX.md` holds one row for each PRD folder in the layout of `index-layout.md`, or the run has stopped.

### Step 6: Print the result

Print this block. Leave out the replacement line unless Step 4 moved the PRD to `Superseded`. When Step 3 found the status unchanged, print `{current status} (unchanged)` as the new status.

```
## PRD status

- PRD: {PRD file}
- Title: {PRD title}
- Previous status: {current status}
- New status: {new status}
- Replaced by: docs/prd/{MMM}-{replacement slug}/
- Index: docs/prd/INDEX.md, {count} rows
```

`{replacement slug}` is the slug from Step 4. `{count}` is the number of rows in the table of `docs/prd/INDEX.md`. After the block, print the list `Index rows corrected:` with each row number that Step 5 recorded and its record. Print `none` under the list when Step 5 recorded no row. End with the next step line for the PRD's status. A status with no line in the table ends the output after the list.

| Status | Next step line |
|--------|----------------|
| Draft | `Next step: run /nq-review-prd on {PRD file}` |
| Approved | `Next step: run /nq-implement {NNN}` |

Done when the block, the list and any next step line are printed.

## Constraints

- **Two files at most.** A run changes only the `**Status**:` line of the PRD file, the `**Replaced by**:` line that a move to `Superseded` adds, and `docs/prd/INDEX.md`. A run with no argument changes no file.
- **PRD files decide.** Every index row comes from a PRD file. No run copies a value from the old index.
- **No attribution.** The index names no tool that wrote it.
