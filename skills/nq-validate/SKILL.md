---
name: nq-validate
description: Check a finished change against the user's ask with one validator agent that never sees the implementer's account of the work.
when_to_use: Load it for one independent check of a built change against the ask, and use nq-review-code for a review against the project's standards.
argument-hint: '<ask-file | "ask"> [base-ref] [--follow-up <ask-file>] [--exclude <folder>] [--repo <folder>]'
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-validate

This skill gives the user's ask and the repository to one agent, the validator. The validator grades the change and writes its findings with a verdict to a results file under `tmp/validate/`. Neither Claude nor the validator fixes anything.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `ask-file` or `"ask"` | The ask, which is the only specification the validator grades against. A path names a file that holds the ask. Text in double quotes is the user's ask, word for word. The ask is required and comes first. |
| `base-ref` | The commit, branch or tag that the change is graded from. The default is `main`. When `git rev-parse --verify main` fails, the default is `master`. |
| `--follow-up <ask-file>` | A second ask file that adds to the first, such as follow-up asks. The validator grades against both files. The default is none. |
| `--exclude <folder>` | A project folder that the validator never lists, searches or reads, such as a folder of planning notes inside the change. |
| `--repo <folder>` | The target repository of the run. With it, read the Target repository section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` and follow it in every step. The default is the install root, which is the folder the session started in. |

## Prerequisites

1. The arguments start with an ask. Text in double quotes holds at least one character other than a space. A path names a file that the Read tool can open. The same holds for the path after any `--follow-up`. When the ask fails either check, stop and print the block below. Print `Verdict: ERROR (no ask)` after the `ERROR:` text.

```
ERROR: No ask specified, or the ask file cannot be read.

Usage: /nq-validate <ask-file | "ask"> [base-ref] [--follow-up <ask-file>] [--exclude <folder>] [--repo <folder>]

Examples:
  /nq-validate docs/billing-export.md
  /nq-validate "Add a CSV export to the billing page. Its totals must match the screen." origin/main
  /nq-validate docs/billing-export.md a1b2c3d --exclude notes/billing/
  /nq-validate docs/billing-export.md a1b2c3d --follow-up notes/follow-up.md
  /nq-validate docs/billing-export.md main --repo services/billing
```

2. After the ask, the arguments hold at most one base ref, at most one `--follow-up <ask-file>`, at most one `--exclude <folder>` and at most one `--repo <folder>`, and nothing else. A token that starts with `--` and is not `--follow-up`, `--exclude` or `--repo` fails this check. A `--follow-up` with no file after it, or an `--exclude` or a `--repo` with no folder after it, also fails. On a failed check, stop and print `ERROR: Unexpected argument {token}.` with the `Usage:` and `Examples:` lines of Prerequisite 1. Print `Verdict: ERROR (unexpected argument)` after the `ERROR:` text.
3. The project is a git repository, so `git rev-parse --show-toplevel` succeeds. With `--repo <folder>`, the command is `git -C <folder> rev-parse --show-toplevel`, and the path it prints is `{repo}`. Otherwise stop and print `ERROR: The project is not a git repository.` With `--repo`, print `ERROR: The folder <folder> is not a git repository.` in its place. Print `Verdict: ERROR (no git repository)` after the `ERROR:` text.
4. The base ref names a commit, so `git rev-parse --verify {base-ref}` succeeds. Otherwise stop and print `ERROR: Base ref {base-ref} does not name a commit.` with the `Usage:` and `Examples:` lines of Prerequisite 1. Print `Verdict: ERROR (unknown base ref)` after the `ERROR:` text.
5. The excluded folder, when `--exclude` names one, passes every check below. When a check fails, stop and print the block after the checks. Print `Verdict: ERROR (excluded folder rejected)` after the `ERROR:` text.
   - The path is relative to the project root, with no leading `/` and no `..` segment.
   - The path holds none of the characters `*`, `?`, `[` and `:`.
   - The path is not empty and is not `.`, the project root.
   - `git ls-files -- {folder}` lists at least one file.
   - The ask file, for an ask given as a file, does not lie under the folder. Neither does any follow-up file.

```
ERROR: Excluded folder {folder} rejected: {the failed check}.

Usage: /nq-validate <ask-file | "ask"> [base-ref] [--follow-up <ask-file>] [--exclude <folder>] [--repo <folder>]

Examples:
  /nq-validate docs/billing-export.md --exclude notes/billing/
  /nq-validate docs/billing-export.md main --exclude notes/billing/
```

6. `git diff --merge-base {base-ref} --name-only` prints at least one path. With an excluded folder, the command ends with `-- . ':(exclude){folder}'`. When the command prints no path, stop and print `ERROR: No change to grade between {base-ref} and the working tree.` Print `Verdict: ERROR (no change to grade)` after the `ERROR:` text.

## Steps

### Step 1: Set the inputs

Take the ask, the base ref, any follow-up file and the excluded folder from the arguments. The ask is the user's own words. An argument may restate an ask that the user gave earlier in the conversation. In that case, pass the user's earlier words, never the restatement.

The change is the output of `git diff --merge-base {base-ref}`. That output covers every commit since HEAD left the base ref, and every staged or unstaged edit to a tracked file. An untracked file is not part of the change. Name each untracked file outside `tmp/` that `git status --short` lists. Tell the user that those files are not graded.

Build a slug from the ask text, or from the ask file's name without its extension. When that name is `ask`, as in a run of `nq-work`, take the name of the folder that holds the file instead. Write the slug in lowercase, and replace each run of characters other than letters and digits with one hyphen. Trim hyphens from both ends. Cut the slug to at most 50 characters at the end of the last whole word. The results file `{results-file}` is `tmp/validate/{YYYYMMDD}-{slug}.md` under the install root, where `{YYYYMMDD}` is today's date. A slug that already starts with eight digits and a hyphen, as a run folder's name does, takes no date in front, so the file is `tmp/validate/{slug}.md`. Check the name with a file search for the file's path without its `.md`, followed by `*`. The search finds nothing for a free name, which is no failure. A name that is taken gets the first free suffix of `-2`, `-3` and so on before `.md`.

Done when the ask, the base ref, the follow-up file or its absence, the excluded folder or its absence and `{results-file}` are set, and each untracked file outside `tmp/` is named to the user.

### Step 2: Create the output folder

Run `mkdir -p tmp/validate` in the install root, which is the folder the session started in. The folder `tmp/` is scratch space for the run. In a run with a target repository, the folder still lies under the install root. Write the folder there as a full path in the command, because the shell may be in the target repository.

Done when `tmp/validate/` exists.

### Step 3: Spawn the validator

Spawn one general-purpose agent with a single `Agent` call and the name `validator`. The validator's kind of work is assurance. Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/models.md` and pass the model and the effort that it gives for that kind. Its prompt carries the inputs of Step 1 and nothing else. Leave out the implementer's account of the work, which is any report, notes, plan, commit rationale or self-assessment.

The validator follows `${CLAUDE_SKILL_DIR}/procedure.md`. It writes `{results-file}` in the layout of `${CLAUDE_SKILL_DIR}/layout.md`. An agent cannot resolve that variable, so the prompt names both files by their installed paths. For an ask in double quotes, the prompt has the `Ask:` line with the user's words. For an ask file, the prompt has an `Ask file:` line with the file's path in place of the `Ask:` line. A follow-up file adds a second `Ask file:` line with its path. With no excluded folder, the `Excluded:` line says `none`. In every run, the prompt gives `{results-file}` and each ask file by its full path, because the validator's shell may start in another folder. Read the Repository paragraph section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` and fill `{repository paragraph}` by it.

```
You are the validator for one change. Grade the change against the ask
below, and never fix anything. Change no file except your results file.

Read ${CLAUDE_PLUGIN_ROOT}/skills/nq-validate/procedure.md in full and follow it. That file
sends you to ${CLAUDE_PLUGIN_ROOT}/skills/nq-validate/layout.md for the layout of
your results file.

{repository paragraph}

Ask: {ask}
Base ref: {base-ref}
Excluded: {folder}
Results file: {results-file}

End with one line that says COMPLETE, FAILED, BLOCKED or NEED-INPUT and
gives your results file path.
```

Done when the validator is spawned with the prompt above and with no part of the implementer's account.

### Step 4: Act on the validator's last line

The validator ends with one line that says COMPLETE, FAILED, BLOCKED or NEED-INPUT. A validator that ends without that line counts as FAILED. A COMPLETE line counts as FAILED when `{results-file}` is missing. A COMPLETE line also counts as FAILED when the `Verdict:` value in `{results-file}` is missing or is other than `PASS`, `FAIL` and `PARTIAL`.

| Line | Action |
|------|--------|
| COMPLETE | Read `{results-file}` down to its first `---` line, and go to Step 5. |
| NEED-INPUT | Read the question in `{results-file}` and put it to the user. Wait for the answer. Send the answer with `SendMessage` to the agent that asked, as its one reply. Act on the line that agent ends with next, by this table. A second NEED-INPUT line ends the run with the reason `asked twice`. |
| BLOCKED | Read the cause in `{results-file}` when the file exists. Remove any part of the implementer's account from the Step 3 prompt. Spawn one fresh agent named `validator-2` with that prompt, on the model and the effort of Step 3, and act on its last line by this table. A second BLOCKED line ends the run with the reason `blocked twice`. |
| FAILED | End the run with the reason `validator failed`. |

The run ends with the reason `question unanswered` when the user declines the question or leaves it open.

Done when the validator's last line is COMPLETE and `{results-file}` holds a `PASS`, `FAIL` or `PARTIAL` verdict, or the run has ended with its reason.

### Step 5: Print the result

Print the block below. Fill it from the first section of `{results-file}`. After a run that ended in Step 4, write `none` for each missing value.

```
Validation finished
- Results file: {results-file}
- Validator verdict: {the Verdict: value in the results file, or "none"}
- Confirmed findings: critical {critical}, error {error}, warning {warning}
```

After the block, print the requirement table and the confirmed findings from the first section of `{results-file}`. A run that ended in Step 4 has no table to print. Print the verdict line last.

Done when the block, any requirement table and findings, and the verdict line are printed.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | `{results-file}` says `Verdict: PASS`. |
| `FAIL` | `{results-file}` says `Verdict: FAIL` or `Verdict: PARTIAL`. The counts go in parentheses, such as `FAIL (1 critical, 2 error, 0 warning)`. |
| `ERROR` | A prerequisite failed, or the run ended in Step 4. The reason goes in parentheses. A failed prerequisite gives its own reason, such as `no ask`. A run that ended in Step 4 gives `validator failed`, `blocked twice`, `asked twice` or `question unanswered`. A failed prerequisite prints this line after its `ERROR:` text. |

## Constraints

- **One validator.** Spawn one validator per run, and spawn `validator-2` only after a BLOCKED line. A second pass on the same change is a new run that the user asks for.
- **Blind inputs.** No part of the implementer's account reaches a validator, in the prompt or in a later message. The one later message is the user's answer to a NEED-INPUT question. A second NEED-INPUT line ends the run with `Verdict: ERROR (asked twice)`.
- **Report, never repair.** Neither Claude nor the validator edits a project file. Apart from the output of the project's own tests, the run writes only the folder `tmp/validate/` and `{results-file}` inside it.
- **Questions go through Claude.** The validator asks the user nothing directly. Each question comes back on a NEED-INPUT line.
- **Plain output.** No file from the run names the tool that wrote it.
