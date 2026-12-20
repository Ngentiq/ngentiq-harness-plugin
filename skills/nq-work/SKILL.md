---
name: nq-work
description: Run one ask from start to finish as a manager, with agents in their own worktrees writing the change, one blind validation, one code review, fix rounds and one checkpoint question to the user.
when_to_use: Load it for an ask that changes files in the project, and use nq-refactor for a restructure that keeps the code's behavior.
argument-hint: "<ask> | --plan <folder> [<follow-up ask>] | <PRD number | --prd NNN | PRD folder | plan.md path> [--repo <folder>]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-work

This skill takes an ask or a plan folder and runs it to a checked result on a work branch. Agents in their own git worktrees write the change, one unit each, and the project's own commands decide the result. Claude plans and coordinates, writes no part of the change and never pushes, tags or merges into a protected branch.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `<ask>` | The change to make, in the user's words. Any text that the other rows do not match is an ask. |
| `--plan <folder>` | Runs the plan folder `plans/P-{NNN}-{slug}/`. Text after the folder is a follow-up ask. |
| `<PRD number \| PRD folder \| plan.md path>` | Hands the source to `nq-implement`. A PRD number is digits only, such as `17`. A PRD folder is `docs/prd/{NNN}-{slug}/`, and a PRD file path `docs/prd/{NNN}-{slug}/{slug}.md` selects the same PRD. A `plan.md` path names a feature plan. |
| `--prd NNN` | The same as a PRD number. |
| `--repo <folder>` | The target repository of the run, as the Target repository section of `${CLAUDE_SKILL_DIR}/units.md` defines it. The default is the install root. The skill takes `--repo <folder>` out of the arguments before it reads the other arguments. Two or more `--repo` without `--plan` make a run across repositories, which Step 1 hands to `nq-implement`. A plan folder is for one repository, so with `--plan` only the first `--repo` counts, and the run says so. |

`${CLAUDE_SKILL_DIR}/units.md` defines the unit, the target repository `{repo}`, the plan folder with its setting `plans.commit`, the unit file, the states, the hand-off file, the planning rules, the agent brief, the project commands, the run folder and the limits. `${CLAUDE_SKILL_DIR}/models.md` gives the model and the effort of each kind of work that a step names next to an agent. In a run with a target repository, every skill that this skill invokes gets `--repo {repo}` as its last argument. Read the Protected branch section of `${CLAUDE_SKILL_DIR}/units.md` before Step 4. It defines a protected branch.

## Prerequisites

1. The arguments hold an ask, `--plan` with a folder, or a source for `nq-implement`. Otherwise stop and print the block below. Print `Verdict: ERROR (no ask)` after the `ERROR:` text.

```
ERROR: No ask given.

Usage: /nq-work <ask> [--repo <folder>]
       /nq-work --plan <folder> [<follow-up ask>] [--repo <folder>]
       /nq-work <PRD number | --prd NNN | PRD folder | plan.md path> [--repo <folder>]

Examples:
  /nq-work add a CSV export to the billing page
  /nq-work 17
  /nq-work --plan plans/P-012-billing-export/
  /nq-work --plan plans/P-012-billing-export/ also export the tax column
  /nq-work add a CSV export to the billing page --repo services/billing
  /nq-work show the rate limit on the account page --repo services/api --repo apps/web
```

2. The project is a git repository, so `git rev-parse --show-toplevel` succeeds. With `--repo <folder>`, the command is `git -C <folder> rev-parse --show-toplevel`, and the path it prints is `{repo}`. Otherwise stop and print `ERROR: The project is not a git repository.` With `--repo`, print `ERROR: The folder <folder> is not a git repository.` in its place. Print `Verdict: ERROR (no git repository)` after the `ERROR:` text. With several `--repo`, run the command once per folder.
3. With `--plan`, the folder holds `handoff.md` and at least one unit file `T-{NNN}.md`. Otherwise stop and print the block below. Print `Verdict: ERROR (bad plan folder)` after the `ERROR:` text.

```
ERROR: The plan folder {folder} holds no handoff.md or no unit file.

Usage: /nq-work --plan <folder> [<follow-up ask>] [--repo <folder>]

Examples:
  /nq-work --plan plans/P-012-billing-export/
```

## Steps

### Step 1: Pick the mode

Take the first row of the table that matches the arguments, with any `--repo <folder>` taken out.

| The arguments | Mode | Action |
|---------------|------|--------|
| Start with `--plan` | planned | Go to Step 3. |
| Any other text, when the arguments held two or more `--repo <folder>` | routed | Invoke `ngentiq:nq-implement` with the Skill tool, with that text as given and then each `--repo <folder>`. `nq-implement` settles the contract between the repositories and runs one plan folder per repository. The run ends when that call returns. |
| Digits only, `--prd` with digits, a `docs/prd/{NNN}-{slug}/` path with or without the ending slash, a `docs/prd/{NNN}-{slug}/{slug}.md` path, or a path that ends in `plan.md` | routed | Invoke `ngentiq:nq-implement` with the Skill tool and those arguments as given. The run ends when that call returns. |
| Anything else | ask | Go to Step 2. |

A routed run prints no verdict line of its own. The `nq-implement` run ends with its own verdict line.

Done when the mode is set, or the routed run has invoked `nq-implement`.

### Step 2: Clarify the ask

Run this step in ask mode only. Read the code that the ask touches. Then find each open point that changes the work, such as the scope, a choice between two designs or the expected output. Ask the user about each open point with `AskUserQuestion`, one question at a time. Ask nothing that the code answers. Record each answer as a clarification of the ask. Without `AskUserQuestion`, print the question and stop with `Verdict: ERROR (question unanswered)`. A declined question also stops the run with that verdict.

Size the clarified ask. One build-test cycle covers it when one agent can change and test it in one pass over one set of paths. Name that set of paths as the fence. An ask that needs more than one cycle goes to `ngentiq:nq-implement` with the Skill tool, with the ask and its clarifications as the argument. The run ends when that call returns, with no verdict line of its own.

Done when the ask is clarified and has a fence, or it has gone to `nq-implement`.

### Step 3: Read the plan folder

Run this step in planned mode only. `{folder}` is the plan folder after `--plan`. Read `handoff.md` and every unit file in the folder. Check every point below. When a check fails, stop and print `ERROR: {folder}: {the failed check}.` Print `Verdict: ERROR (bad plan folder)` after the `ERROR:` text.

- `source_kind` is `ask`, `feature-plan` or `prd`, and the body holds `# Ask 1`.
- Every `status` is a state of the States section of `units.md`.
- Every `depends-on` entry names a lower-numbered unit file of the folder.

Then compare `repository` in `handoff.md` with `{repo}`. A `handoff.md` with no `repository` key names the install root. When the two are not the same repository, stop and print `ERROR: The plan folder {folder} is for the repository {repository}, and this run changes {repo}.` Print `Verdict: ERROR (wrong repository)` after the `ERROR:` text.

Set each `failed` and `skipped` unit to `pending` with Edit, so that this run starts it again.

A follow-up ask after the folder is clarified by the first paragraph of Step 2. Append it to `handoff.md` as the section `# Ask {N}`, where `{N}` is one more than the highest Ask number. Write one unit file per unit that the follow-up ask needs, with the next free numbers. Each new unit file follows the Unit file section and the Planning rules of `units.md`.

With `plans.commit` set to `true`, Step 4 commits these changes once the work branch is set. Otherwise no step commits them.

Done when the checks pass, the plan folder is for `{repo}`, no unit is `failed` or `skipped`, and any follow-up ask has its section and its unit files.

### Step 4: Set the work branch and the base

Run `git branch --show-current`. Take the first row that matches.

| Current branch | Action |
|----------------|--------|
| Empty output, which is a detached HEAD | Stop and print `ERROR: HEAD is detached. Check out a branch.` and `Verdict: ERROR (detached HEAD)`. |
| Planned mode, and `branch` in `handoff.md` names another branch `{branch}` | Stop and print `ERROR: The plan folder runs on {branch}. Check out {branch}.` and `Verdict: ERROR (wrong branch)`. |
| A protected branch | Ask one question with `AskUserQuestion`: create `nq/{YYYYMMDD}-{slug}`, or stop. On the first answer, run `git branch --list nq/{YYYYMMDD}-{slug}`, which exits 0 and prints the branch only when it exists. When it prints the branch, add the first free suffix of `-2`, `-3` and so on to the name. Then run `git switch -c` with the name. Stop with `Verdict: ERROR (stopped at protected branch)` on the second. |
| Any other branch | Keep it. |

`{YYYYMMDD}` is today's date. `{slug}` is the slug that the Run folder section of `units.md` defines.

The base `{base-id}` is the full id that `git rev-parse HEAD` prints now. In planned mode, a `base` that `handoff.md` already holds is `{base-id}` instead. When that `base` is empty, write `{base-id}` as `base` and the work branch as `branch` with Edit. When `handoff.md` then has no `repository` key, write `{repo}` as `repository` too.

In planned mode, commit the paths below on the work branch in every run, whether or not `base` was empty. With `plans.commit` set to `true`, `{folder}` is the first path, when `git status --porcelain -- {folder}` prints a line for it. Otherwise the plan folder is no path of the commit. When `prd` in `handoff.md` is set, `{PRD folder}` is the folder `docs/prd/{NNN}-{slug}/` that holds the PRD file in `source`. The paths then also hold `{PRD folder}` and `docs/prd/INDEX.md`, each only when `git status --porcelain -- {path}` prints a line for it. A PRD is committed whatever `plans.commit` says. Run `git add` with those paths, and then `git commit -m '<message>'`, with a conventional message. Skip the commit when there is no path.

Without `AskUserQuestion`, print the branch question and stop with `Verdict: ERROR (question unanswered)`. A declined branch question also stops the run with that verdict.

Done when the work branch is checked out, `{base-id}` is set and any plan folder or PRD change is committed, or the run has stopped.

### Step 5: Run the units

Invoke `ngentiq:nq-orchestrate` with the Skill tool. In planned mode, the argument is `--plan {folder}`. When no unit is `pending`, skip the call and go to Step 6. Every unit is then `done`. In ask mode, the argument is `{requirement}; fence {paths}`. `{requirement}` is the ask with its clarifications, word for word, and `{paths}` is the fence of Step 2.

Read the result rows and the `Verdict:` line. In planned mode, read each unit file's `status` too, because the unit files decide. Take the first row that matches.

| Result | Action |
|--------|--------|
| No `Verdict:` line, or `Verdict: ERROR` | Stop the run with the reason `orchestrate error`, and go to Step 10. |
| A unit is not `done` | Skip Step 6 and Step 7, and go to Step 8. |
| Every unit is `done` | Go to Step 6. |

Done when `nq-orchestrate` has returned or the call is skipped, and the next step is chosen.

### Step 6: Validate and review the change

`{run folder}` is the run folder of `units.md`. Invoke `ngentiq:nq-validate` with the Skill tool and the arguments below. Take the first row that matches.

| Source | Ask file |
|--------|----------|
| `source_kind` is `prd` | The PRD file in `source`. When `handoff.md` holds an `# Ask` section after `# Ask 1`, write those sections to `{run folder}/ask.md` with Write. That file is the follow-up file. |
| `source_kind` is `feature-plan` | `{run folder}/ask.md`. Write to it with Write the `# Feature plan` title, the `## Overview` section and the `## Requirements` section of the `plan.md` that `source` names, followed by every `# Ask` section of `handoff.md`. |
| Any other run | `{run folder}/ask.md`. Write to it with Write the user's ask, its clarifications and each Step 9 `Change` answer, or every `# Ask` section of `handoff.md`. |

An ask may hold a sentence that orders how the run goes and asks for nothing in the change, such as an ordered check, the number of units or a push. Leave each such sentence out of `{run folder}/ask.md`, because the validator can grade no file against it. The sentence stays in `handoff.md`.

The base ref is `{base-id}`. With a follow-up file, add `--follow-up {run folder}/ask.md`. In planned mode with `plans.commit` set to `true`, add `--exclude {folder}`. Without that setting git does not track the plan folder, and `nq-validate` rejects an excluded folder that git does not track. The arguments are the ask file path, `{base-id}`, any `--follow-up` and any `--exclude {folder}`, in that order. In a run with a target repository, `--repo {repo}` follows them, and the ask file and the follow-up file are given by their full paths. A validation with `Verdict: ERROR` stops the run with the reason `validation error`, and the run goes to Step 10.

After any other validation verdict, run the review. `{n}` counts the reviews of this run from 1. In ask mode, the review arguments `{review arguments}` are `--branch {base-id}`. That form reviews only the lines that the change adds or changes. In planned mode, `--branch` would show the reviewer a committed unit file or the PRD. There, `{review arguments}` are the paths that `git diff --name-only --diff-filter=d {base-id}..HEAD -- .` lists. With `plans.commit` set to `true`, that command also ends with `':(exclude){folder}'`. With `{PRD folder}` set, that command also ends with `':(exclude){PRD folder}' ':(exclude)docs/prd/INDEX.md'`. When that command lists no path, record the review as `not run` with the reason `no changed file`, spawn no reviewer and go to Step 7. Otherwise spawn one general-purpose agent with the `Agent` tool and the name `reviewer-{n}`. The reviewer's kind of work is execution. Read `${CLAUDE_SKILL_DIR}/models.md` and pass the model and the effort that it gives for that kind. The review results file `{review results file}` is `{run folder}/review-{n}.md`. In a run with a target repository, `{review arguments}` end with `--repo {repo}`, and the prompt names `{review results file}` by its full path. Read the Repository paragraph section of `${CLAUDE_SKILL_DIR}/units.md` and fill `{repository paragraph}` by it. Send this prompt.

```
Review one change. Change no file except {review results file}. Run each
shell command alone, in its own call, with each folder written in full
and no shell variable.

{repository paragraph}

Invoke the skill ngentiq:nq-review-code with the Skill tool and these arguments:
{review arguments}

Write its full output, with its verdict line, to {review results file}.

End with one line that says COMPLETE, FAILED, BLOCKED or NEED-INPUT and
gives the path of that file.
```

Read only the reviewer's last line and `{review results file}`. Neither the validator nor the reviewer gets an agent's report, a unit file or `handoff.md`. A reviewer that ends without COMPLETE, or leaves no review results file, stops the run with the reason `review error`, and the run goes to Step 10.

Done when the validation verdict is recorded and the review results file or the review's `not run` reason is recorded, or the run has stopped.

### Step 7: Fix the counted findings

A counted finding is one of these:

- a FAIL or PARTIAL requirement in the validation results file
- a finding in the validation results file whose severity is counted
- a finding in the review results file whose severity is counted and whose line belongs to the change
- a deciding command of Step 8, other than the secret scan, that did not exit 0
- a finding of an ordered check of Step 8 that carries the mark `confirmed` and a severity that is counted

The validation and the review grade their findings on one scale: `critical`, `error`, `warning` and `info`. `verification.fix_severity` in `.ngentiq/config.yml` sets the lowest severity that is counted.

| `verification.fix_severity` | Severities that are counted |
|-----------------------------|-----------------------------|
| `error` | `critical` and `error` |
| `warning` | `critical`, `error` and `warning` |

A missing key, or a value other than `warning`, is `error`. A finding under Unproven in the validation results file and an `info` finding of the review are counted with neither value.

A review finding belongs to the change when `git diff -U0 {base-id}..HEAD -- {file}` shows its line as added or changed. `{file}` is the file that the finding names. A finding also belongs to the change when its line lies in a function or method that holds an added or changed line. `git diff -W {base-id}..HEAD -- {file}` shows each such function in full. A review finding outside the change is a note in the report and drives no fix round.

A finding of the validation or of the review conflicts with a project rule when its fix would break a rule that one of the project's instruction files states, such as `CLAUDE.md` or a standards document. The project rule wins. Such a finding is not counted and drives no fix round. It goes to the report and is shown at the checkpoint with the line `Conflicts with the project rule: {rule}`, where `{rule}` quotes the rule and names its file. The person decides there.

With no counted finding open, go to Step 8. Read `{review_max}` by the Limits section of `units.md`. When `{review_max}` rounds have run, go to Step 8 and carry each open finding to the report.

Run one fix round. In planned mode, write one fix unit per counted finding, with `fixes` set to its results file, or to the command for a failed command. Quote the finding in the Description, and follow the Planning rules. With `plans.commit` set to `true`, commit the fix units with `git add {folder}` and `git commit -m '<message>'`. Then invoke `ngentiq:nq-orchestrate` with `--plan {folder}` and the new unit numbers. In ask mode, invoke `ngentiq:nq-orchestrate` once with every counted finding, quoted, as the requirement. The fence is the fence of Step 2 and each path that the findings name. That call is one fix slice.

An `nq-orchestrate` result that ends with `Verdict: ERROR`, or that has no `Verdict:` line, stops the run with the reason `orchestrate error`. Go to Step 10.

After the round, read each finding's `file:line` in the merged files. A finding whose fault is still there stays open. A finding with no `file:line` closes when its fix unit or fix slice is `done`. A fix that is not `done` ends the rounds. Its finding stays open. Otherwise repeat this step.

Done when no counted finding is open, the rounds are spent, a fix has ended without `done`, or the run has stopped.

### Step 8: Run the deciding commands

Read `project.test_command` and `verification.check_commands` from `.ngentiq/config.yml`. A missing file or key leaves the value empty. Run each command once by the Project commands section of `${CLAUDE_SKILL_DIR}/units.md`, with `{base-id}` as `{since}`. A check command then runs when a file of the whole change lies under its `paths`, and is recorded as `skipped` otherwise. Run the test command first. Then run each check command. An empty test command is listed as not configured. A command for which `nq-orchestrate` recorded an exit code in this run, while HEAD was the commit that is HEAD now, keeps that exit code and is not run again. A command that `nq-orchestrate` skipped there, in a run of the commands whose `{since}` was `{base-id}`, stays `skipped` and is not run again. A command that it skipped with a later commit as `{since}` is run here, because an earlier merge of the change may lie under its `paths`.

Then run the secret scan in an agent. `{head-id}` is the full id that `git rev-parse HEAD` prints now. The scan arguments `{scan arguments}` are `--range {base-id}..{head-id}`. `{k}` counts the secret scans of this run from 1, and the scan results file `{scan results file}` is `{run folder}/secret-scan-{k}.md`. Spawn one general-purpose agent with the `Agent` tool and the name `secret-scan-{k}`. The agent's kind of work is execution, with the model and the effort that `${CLAUDE_SKILL_DIR}/models.md` gives for that kind. In a run with a target repository, `{scan arguments}` end with `--repo {repo}`, and the prompt names `{scan results file}` by its full path. Read the Repository paragraph section of `${CLAUDE_SKILL_DIR}/units.md` and fill `{repository paragraph}` by it. Send this prompt.

```
Scan one range of commits for secrets. Change no file except
{scan results file}. Run each shell command alone, in its own call, with
each folder written in full and no shell variable.

{repository paragraph}

Invoke the skill ngentiq:nq-scan-secrets with the Skill tool and these arguments:
{scan arguments}

Write its full output to {scan results file}. That is the scanner's
output unchanged, then one line `Exit code: {code}` with the scanner's
exit code, or `Exit code: none` when the scanner did not run, and then
the skill's verdict line as the last line.

End with one line that says COMPLETE, FAILED, BLOCKED or NEED-INPUT and
gives the path of that file.
```

Read only the agent's last line and `{scan results file}`. The scan's verdict is the `Verdict:` line of that file, and the scanner's exit code is its `Exit code:` line. An agent that ends without COMPLETE, or a file that lacks either line, leaves the scan recorded as not run. So does `Exit code: none`. Record the verdict line beside the scan's exit code.

Record each command's exit code, including the scanner's. A denied or timed-out command is recorded as not run. A skipped command is no failure and no finding. An exit code outranks every agent's verdict.

Then run the ordered checks. An ordered check is a further check of the built change that the user ordered for this run, in a message of this conversation or in an instruction file of the project, such as a review by a second model. With no such order, this paragraph and the next do nothing. Run the ordered checks only when every unit is `done` and no deciding command other than the secret scan failed. Run each ordered check that has not run in this run, the way its order says, on the commit `{head-id}`. Start several ordered checks in one turn. An agent that an ordered check starts does work of the kind that its order names. When the order names no model and no kind, the kind is execution, with the model and the effort that `${CLAUDE_SKILL_DIR}/models.md` gives for it. `{m}` counts the ordered checks from 1. When the order does not say how the check runs, spawn one general-purpose agent with the `Agent` tool and the name `ordered-check-{m}`, and send the prompt below. Fill `{repository paragraph}` by the Repository paragraph section of `${CLAUDE_SKILL_DIR}/units.md`. `{what to check and what to report}` is the part of the user's order that says what the check looks for and what it reports, in the user's words. Leave out the words that say who runs the check and when, such as "have one fresh agent review" or "before you ask me". Those words are for this session, and an agent that reads them may start another agent. The agent writes no file. Claude writes the results file from the agent's last message.

```
Check one change, as its user ordered. Change no file. Run each shell
command alone, in its own call, with each folder written in full and no
shell variable.

{repository paragraph}

Check for: {what to check and what to report}
The change: the commits {base-id}..{head-id}. Read it with
`git diff {base-id}..{head-id}` and read each changed file in full.

End with one line for each finding, as `{file}:{line}: {the fault}`.
With no finding, end with the line `No findings.`
```

A check that is ordered and cannot run, because a unit is not `done` or a deciding command failed, gets no file. The report lists it with `none` as its commit and its results file, and the reason in the Findings column. Write what each check returns, unchanged, to `{run folder}/ordered-check-{m}.md` with Write, under one line that names the check and `{head-id}`. An ordered check runs once in a run, unless its order asks for another pass after a fix.

Then read the `file:line` of each finding of an ordered check in the code. A finding that the code confirms gets the mark `confirmed` and a severity on the scale of Step 7. Any other finding gets the mark `not confirmed` and the reason. Write each mark under its finding in the same file. A confirmed finding whose severity is counted is a counted finding of Step 7. The ordered checks run here, before the checkpoint question, so the user answers that question once, with every finding listed.

A secret scan that did not exit 0 is an open finding. It goes to the report and is shown at the checkpoint, and it never sends the run to Step 7, because a fix commit cannot take a secret out of an earlier commit. A commit that adds `nq-secret-ok` to a flagged line clears it in a later scan of the range. A line in a file that cannot hold a comment, such as JSON, is cleared by a commit that adds an entry under `secret_scan.allow` in `.ngentiq/config.yml` that names the file and the exact line, as `${CLAUDE_PLUGIN_ROOT}/skills/nq-scan-secrets/output.md` describes. The person decides at the checkpoint whether a finding holds no secret. Any other command that did not exit 0 is a counted finding. When a unit is not `done`, go to Step 9. Otherwise, while fewer than `{review_max}` fix rounds have run, such a finding sends the run to Step 7, and so does a counted finding of an ordered check. In every other case go to Step 9.

Done when every deciding command has an exit code, `skipped` or a not-run reason, every ordered check that could run has its file with a mark under each finding, and the next step is chosen.

### Step 9: Ask the checkpoint question

Show the user the live result, such as the output of the command or the screen that the change adds, run in this session. Show the numbers of the result, each taken from a command that ran in this run. A command that ran through the program of the Project commands section left its whole output in its log file. Read the live result and its numbers from that log file, and do not run the command again for them. Then list every finding of the validation results file and of each review results file, counted or not, with its severity and its `file:line`. List every finding of each ordered check file of Step 8 too, with its mark and the name of its check. With no finding, say so. The numbers reconcile when all of these hold:

- Every unit is `done`.
- Every deciding command exited 0 or was skipped.
- No counted finding is open.
- The shown numbers agree with each other.

Ask one question with `AskUserQuestion`. The options are below, in this order.

| Option | Label |
|--------|-------|
| Accept the change as built | `Accept`, with `(Recommended)` when the numbers reconcile |
| Make one or more changes, which the user names | `Change` |
| Reject the change | `Reject` |

The answer is a requirement. On `Change`, ask one follow-up question with `AskUserQuestion` for the changes, and take its answer as the follow-up ask. A declined follow-up question counts as `Reject`. In planned mode, append the follow-up ask as the next `# Ask {N}` with unit files, as Step 3 sets out. With `plans.commit` set to `true`, commit them with `git add {folder}` and `git commit -m '<message>'`, with a conventional message. In ask mode, Step 5 runs one unit with the follow-up ask as `{requirement}` and the paths it touches as the fence. Go to Step 5. On `Accept`, record the answer and go to Step 10.

On `Reject`, record the answer. A rejection ends the run, and every unit keeps its state. Go to Step 10, and end with `Verdict: FAIL` with the reason `checkpoint rejected`. A declined question counts as `Reject`.

Without `AskUserQuestion`, print the result and the question. Go to Step 10, and end with `Verdict: ERROR (no checkpoint)`.

Done when the user's answer, with the follow-up answer on `Change`, or a declined question as `Reject`, is recorded and the next step is chosen, or the question is printed without `AskUserQuestion`.

### Step 10: Print and write the report

Read `${CLAUDE_SKILL_DIR}/layout.md` in full. Fill its layout from the unit files, `handoff.md`, the results files and the exit codes of this run. When a unit is not `done` after Step 5, list the validation and the review as `not run`, with the reason `a unit is not done`. The last line of the report is the run's verdict line. Write the report to `{run folder}/report.md` with Write, then print it.

Done when the report is printed and written, and the verdict line is the last line printed.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | Every unit is `done`, every deciding command exited 0 or was skipped, no counted finding is open and the user accepted. |
| `FAIL` | The run finished, and a `PASS` condition does not hold. The parentheses name what is open, joined by commas, such as `FAIL (1 unit failed, 2 commands failed, 3 findings open, checkpoint rejected)`. |
| `ERROR` | The run stopped. The reason goes in parentheses: `no ask`, `no git repository`, `bad plan folder`, `wrong repository`, `detached HEAD`, `stopped at protected branch`, `wrong branch`, `question unanswered`, `orchestrate error`, `validation error`, `review error` or `no checkpoint`. A failed prerequisite prints this line after its `ERROR:` text. |

A routed run prints no verdict line, because `nq-implement` ends it with its own.

## Constraints

- **Claude manages.** Claude writes unit files, `handoff.md`, `ask.md`, the ordered check files and the report, and no part of the change. Agents write the change in their own worktrees through `nq-orchestrate`.
- **No push and no protected merge.** Never push, tag or merge into a protected branch.
- **Blind checks.** The validator and the reviewer never see an agent's report, a unit file or `handoff.md`.
- **Exit codes decide.** A command's exit code from this run outranks every agent's verdict. Every number shown to the user comes from a command in this run. The Bash tool reports an exit code other than 0 as a line `Exit code {n}` in its result, and a call that returns with no such line exited 0. A summary line that a command prints never stands in for its exit code.
- **One question at a time.** Ask the user each question alone, with `AskUserQuestion`.
- **Read the state before stating it.** The person may act outside the session during a run: push, merge, pull, edit a file or switch a branch. Before Claude says what is done, what is left or what comes next, and after every answer from the person, it reads the state it speaks of in that turn, with a command or a file read: the branch, the commits, the unit files and the files of the run. A fact recalled from earlier in the run is not a reading.
- **General-purpose agents.** Every agent the run spawns is a general-purpose agent.
- **Verdict skills run in agents.** The review of Step 6 and the secret scan of Step 8 each run in an agent, and Claude reads only the agent's last line and its results file. Run by hand, `nq-review-code` and `nq-scan-secrets` run in the person's session.
- **One command per shell call.** Claude follows the paragraph that replaces `{shell rule}` in the Agent brief section of `${CLAUDE_SKILL_DIR}/units.md`. Read it there. A command taken from `.ngentiq/config.yml` runs as configured, through the program of the Project commands section of `units.md`. When `shell.one_command_rule` in `.ngentiq/config.yml` is `false`, this rule is off, and Claude does not apply that paragraph.
