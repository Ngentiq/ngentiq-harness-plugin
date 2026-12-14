---
name: nq-review-prd
description: Review one PRD for completeness, feasibility against the code and readiness to build, and print the findings with a verdict.
when_to_use: Load it for a pass or fail check of a drafted PRD, and use nq-generate-prd to write a PRD or nq-review-code to review code.
argument-hint: "<PRD number | path> [--repo <folder>]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-review-prd

This skill reviews one product requirements document (PRD) for completeness, feasibility against the code and readiness to build. It prints each finding, one question for each failing row of the Sections table and a verdict line. It never edits the PRD or any other file.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `<PRD number>` | The number of a PRD, with or without leading zeros, such as `17` or `017`. It selects the PRD in the folder `docs/prd/{NNN}-{slug}/`. |
| `<path>` | The path of a PRD file, or of a PRD folder such as `docs/prd/017-login-audit/`. |
| `--repo <folder>` | The target repository of the run. With it, read the Target repository section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` and follow it in every step. The default is the install root, which is the folder the session started in. A given path is then relative to the target repository. |

The PRD has no default. The skill takes `--repo <folder>` out of the arguments first. Of the rest, an argument of digits only is a PRD number. Any other argument is a path.

## Prerequisites

1. An argument is given. Otherwise stop and print the block below. Print `Verdict: ERROR (no PRD specified)` after the `ERROR:` text.

```
ERROR: No PRD specified.

Usage: /nq-review-prd <PRD number | path> [--repo <folder>]

Examples:
  /nq-review-prd 017
  /nq-review-prd docs/prd/017-login-audit/login-audit.md
  /nq-review-prd 017 --repo services/billing
```

With `--repo <folder>`, the folder is a git repository, so `git -C <folder> rev-parse --show-toplevel` succeeds. The path that the command prints is `{repo}`. Otherwise stop and print `ERROR: The folder <folder> is not a git repository.` Print `Verdict: ERROR (no git repository)` after the `ERROR:` text.

2. A PRD number matches exactly one PRD folder. Pad the number with leading zeros to three digits as `{NNN}`. List the files that match `docs/prd/{NNN}-*/*`. The folders that hold them are the matching folders. With no matching folder, stop and print the block below. Print `Verdict: ERROR (PRD not found)` after the `ERROR:` text.

```
ERROR: No PRD folder matches docs/prd/{NNN}-*/.

Usage: /nq-review-prd <PRD number | path> [--repo <folder>]

Examples:
  /nq-review-prd 017
```

With several matching folders, stop and print the block below. Print `Verdict: ERROR (several PRDs match)` after the `ERROR:` text.

```
ERROR: Several PRD folders match docs/prd/{NNN}-*/: {each matching folder}.

Usage: /nq-review-prd <path> [--repo <folder>]

Examples:
  /nq-review-prd docs/prd/017-login-audit/
```

3. A path exists. A path to a file makes that file the PRD file. A path to a folder makes that folder the PRD folder. When the path does not exist, stop and print the block below. Print `Verdict: ERROR (path not found)` after the `ERROR:` text.

```
ERROR: The path {path} does not exist.

Usage: /nq-review-prd <PRD number | path> [--repo <folder>]

Examples:
  /nq-review-prd docs/prd/017-login-audit/login-audit.md
```

The name of a PRD folder has the form `{NNN}-{slug}`, where `{NNN}` is three digits. When a given folder's name has another form, stop and print the block below. Print `Verdict: ERROR (not a PRD folder)` after the `ERROR:` text.

```
ERROR: The folder {path} is not a PRD folder of the form docs/prd/{NNN}-{slug}/.

Usage: /nq-review-prd <PRD number | path> [--repo <folder>]

Examples:
  /nq-review-prd docs/prd/017-login-audit/
```

4. The PRD folder holds the PRD file `{slug}.md`, where `{slug}` is the folder's name without its number and the hyphen after it. This prerequisite applies when a PRD number or a folder path selects the PRD. Otherwise stop and print `ERROR: The PRD folder {PRD folder} holds no file {slug}.md.` Print `Verdict: ERROR (PRD file missing)` after it.

## Steps

### Step 1: Read the PRD

Read `${CLAUDE_SKILL_DIR}/checks.md` in full. Read the PRD file in full and find the headings of the sections that `checks.md` lists. A file that Read cannot open ends the run. Print `ERROR: The file {PRD file} could not be read.` and then `Verdict: ERROR (PRD file unreadable)`. A file with none of those headings ends the run too. Print `ERROR: The file {PRD file} holds none of the PRD sections.` and then `Verdict: ERROR (not a PRD)`.

Take these parts from the PRD:

- the title and the five header lines of the document header
- the lines of each section and subsection
- the rows of 3.2 Functional Requirements, with each row's id, requirement, priority and acceptance criteria
- the rows of 11 Open Questions, with each row's question, proposed resolution and status
- each `NEEDS-INPUT` and `ASSUMPTION` marker, with the section or the header that holds it

A PRD with no functional requirement row still continues to Step 2.

Done when the parts are taken from the PRD, or the run has ended with an `ERROR` verdict.

### Step 2: Check the sections

Run the checks of the Sections, Document header, Markers, Placeholders and Pass rules headings of `${CLAUDE_SKILL_DIR}/checks.md` on the PRD. Record each finding with these fields:

- the section, or the document header
- the fault, in one sentence
- for a finding on a row of 3.2, the row's id and the issue type from `checks.md`

Give each section in `checks.md` and the document header the status `PASS` or `FAIL` by the rules of `checks.md`.

Done when every section in `checks.md` and the document header has a status, and every finding is recorded.

### Step 3: Check feasibility against the code

List the references that the Feasibility heading of `${CLAUDE_SKILL_DIR}/checks.md` names. Note for each reference its kind, its section, and whether the PRD calls it new, existing or modified, or does not say. A PRD with no reference skips the rest of this step.

Check ten or fewer references inline with file listings, text searches and reads. For more than ten references, spawn one Explore agent with the `Agent` tool for each kind that holds a reference, at most three agents. Each agent's kind of work is scout. Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/models.md` and pass the model and the effort that it gives for that kind. Give each agent this prompt. Read the Repository paragraph section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` and fill `{repository paragraph}` by it.

```
Check each reference below against the code of this project, and change no file.
Run each shell command alone, in its own call, with each folder written in full and no shell variable.
{repository paragraph}
Read ${CLAUDE_PLUGIN_ROOT}/skills/nq-review-prd/checks.md, under the heading Feasibility, for the rule of each flag.
Give each reference one flag of VERIFIED, UNVERIFIED or CONFLICT.
The PRD's status is {PRD status}.
Add a reason of one sentence and the file that settles it.
End with a last line of COMPLETE, FAILED, BLOCKED or NEED-INPUT.

References:
{one line for each reference of this kind, with its section and new, existing, modified or not stated}
```

`{PRD status}` is the text after `**Status**:` in the document header, or `unknown` when the header has no such line. The prompt names the installed path of `checks.md` because the agent does not have the skill folder variable. An agent that fails or returns nothing counts as failed. So does an agent whose last line is anything other than `COMPLETE`. The skill checks the references of a failed agent inline and notes the agent in the output.

Give each reference the flag that `checks.md` sets. Each `CONFLICT` is a finding against the section that names the reference. That section's status becomes `FAIL`.

Done when every reference has a flag and every `CONFLICT` is recorded as a finding, or the PRD has no reference.

### Step 4: Print the review

Read `${CLAUDE_SKILL_DIR}/layout.md` in full. Print the review in its layout, with the verdict line last.

Done when the review is printed in the layout of `layout.md` and ends with its verdict line.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | Neither the document header nor any section has the status `FAIL`. An `UNVERIFIED` flag, an `ASSUMPTION` marker, a `NEEDS-INPUT` marker in the document header, the author marker in 12.3 Change Log and an open question with a proposed resolution leave the verdict `PASS`. |
| `FAIL` | At least one section or the document header has the status `FAIL`. These findings make a status `FAIL`: a missing section heading, a section with nothing beyond its heading and markers, an unmet pass rule, a failed header condition, a placeholder, a `NEEDS-INPUT` marker in a section, an open question with no proposed resolution, and a `CONFLICT` flag. The count of failing rows goes in parentheses, such as `FAIL (3 failing rows)`. |
| `ERROR` | The run stopped before the review. The reason in parentheses is `no PRD specified`, `no git repository`, `PRD not found`, `several PRDs match`, `path not found`, `not a PRD folder`, `PRD file missing`, `PRD file unreadable` or `not a PRD`. A failed prerequisite prints this line after its `ERROR:` text, and so does Step 1. |

## Constraints

- **Read only.** Edit, create and delete no file, and run no git command that writes. The review is printed and never saved to a file.
- **Report, never repair.** State each fault and the question that settles it. Rate no PRD quality, propose no rewrite and recommend no other approach.
- **Checks decide.** Add no check that `checks.md` does not hold. The same PRD and the same code give the same verdict.
- **One question per failing row.** Each failing row of the Sections table gets exactly one question under Questions to settle.
