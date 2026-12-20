---
name: nq-build
description: Take one feature from a description to its pull request by running the PRD, planning, work and pull request skills in order, and stop at the first stage that does not pass.
when_to_use: Load it to carry one feature from its PRD to its pull request, and use nq-work to run a single ask or one plan folder.
argument-hint: "<feature description | PRD number> [--repo <folder>]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-build

This skill takes a feature description or the number of an existing product requirements document (PRD). It runs the skill of each stage in order with the Skill tool, up to the pull request text that `nq-generate-pr` writes and the pull request that `nq-open-pr` opens from it. The PRD review and the pull request text each run in an agent. The skill writes no file itself and keeps no state file. It pushes nothing and opens no pull request itself. `nq-open-pr` does both in the last stage, on the user's yes.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `<feature description>` | The feature to build, in the user's words. Stage 1 writes its PRD. |
| `<PRD number>` | The number of an existing PRD, such as `17` or `017`. It selects the PRD in `docs/prd/{NNN}-{slug}/` and skips stage 1. |
| `--repo <folder>` | The target repository of the run. With it, read the Target repository section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` and follow it in every step. The default is the install root. The skill takes `--repo <folder>` out of `$ARGUMENTS` before it reads the other argument. It takes one `--repo`, and a run across repositories starts with `nq-implement`. |

In a run with a target repository `{repo}`, every skill invocation in Steps 1 to 8 ends with `--repo {repo}`, and so does the resume command.

An argument of digits only is a PRD number. A path of the form `docs/prd/{NNN}-{slug}/` or `docs/prd/{NNN}-{slug}/{slug}.md` counts as the PRD number `{NNN}`. Any other argument is a feature description. `{NNN}` is the PRD number padded with zeros to three digits.

A stage passes when its skill ends with `Verdict: PASS`. `nq-generate-prd` and `nq-prd-status` print no verdict line. For them, each step names the block that counts as a pass. Their stage verdict line is their `ERROR:` line, or their last line when they print none. The skill ignores each `Next step:` line that a stage prints. To stop the run at a stage, record the stage, its stage verdict line and the resume command, and go to Step 9. The resume command is `/nq-build {feature description}` at stage 1 and `/nq-build {NNN}` at every later stage.

Steps 2 and 7 each run a skill that ends with a verdict in an agent, and Claude reads only the agent's last line and its results file. There the skill's verdict line is the last line of the results file. The results folder `{results folder}` is `tmp/nq-build/{NNN}-{slug}/` under the install root, named after the PRD folder `docs/prd/{NNN}-{slug}/` that holds `{PRD file}`. A rerun writes over the results files of an earlier run, and no step reads a results file that this run did not write. `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/models.md` gives the model and the effort of the kind of work that each of those steps names.

## Prerequisites

1. An argument is given. Otherwise stop and print the block below. Print `Verdict: ERROR (no argument)` after the `ERROR:` text.

```
ERROR: No feature description or PRD number given.

Usage: /nq-build <feature description | PRD number> [--repo <folder>]

Examples:
  /nq-build add a CSV export to the billing page
  /nq-build 017
  /nq-build 017 --repo services/billing
```

2. With `--repo <folder>`, the folder is a git repository, so `git -C <folder> rev-parse --show-toplevel` succeeds. The path that the command prints is `{repo}`. Otherwise stop and print `ERROR: The folder <folder> is not a git repository.` Print `Verdict: ERROR (no git repository)` after the `ERROR:` text.

3. A PRD number matches exactly one PRD folder, which holds the PRD file. This prerequisite applies to a PRD number. List the files that match `docs/prd/{NNN}-*/*`. `{slug}` is the folder's name without `{NNN}-`, and `{PRD file}` is `docs/prd/{NNN}-{slug}/{slug}.md`. Take the first row that fails, print its `ERROR:` line and then its verdict line.

| Failed condition | `ERROR:` line | Verdict line |
|------------------|---------------|--------------|
| No folder matches | `ERROR: No PRD folder matches docs/prd/{NNN}-*/.` | `Verdict: ERROR (PRD not found)` |
| Several folders match | `ERROR: Several PRD folders match docs/prd/{NNN}-*/: {each matching folder}.` | `Verdict: ERROR (several PRDs match)` |
| The folder holds no `{slug}.md` | `ERROR: The PRD folder docs/prd/{NNN}-{slug}/ holds no file {slug}.md.` | `Verdict: ERROR (PRD file missing)` |

## Steps

### Step 1: Write the PRD

This step is stage 1. With a PRD number, record stage 1 as `skipped` and go to Step 2. Otherwise invoke `ngentiq:nq-generate-prd` with the feature description. The stage passes when the skill prints the `## PRD written` block. Take `{PRD file}` from its `- PRD:` line and `{NNN}` from the number of that file's folder. Any other result stops the run at stage 1.

Done when `{PRD file}` and `{NNN}` are set, stage 1 is skipped, or the run has stopped.

### Step 2: Review the PRD

This step is stage 2. Read `{PRD file}`. `{status}` is the text after its first `**Status**:` line, with spaces trimmed and case ignored. Take the first row that matches.

| `{status}` | Action |
|------------|--------|
| `Superseded` | Print `ERROR: {PRD file} is superseded.` Go to Step 9 with `Verdict: ERROR (PRD superseded)`. |
| `Approved`, `In Progress` or `Implemented` | Record stages 2 and 3 as `skipped`, and go to Step 4. |
| `Draft` | Run `ngentiq:nq-review-prd` in an agent, as the next paragraph sets out. |
| No `**Status**:` line, or other text | Print `ERROR: {PRD file} has no status that nq-prd-status reads.` Go to Step 9 with `Verdict: ERROR (no status line)`. |

For a `Draft` PRD, spawn one general-purpose agent with the `Agent` tool and the name `prd-reviewer`. The agent's kind of work is execution. Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/models.md` and pass the model and the effort that it gives for that kind. `{skill}` is `ngentiq:nq-review-prd`, and `{skill arguments}` are `{NNN}`. The results file `{results file}` is `{results folder}/review-prd.md`, and the prompt names it by its full path. In a run with a target repository, `{skill arguments}` end with `--repo {repo}`. Read the Repository paragraph section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` and fill `{repository paragraph}` by it. Send this prompt.

```
Run one skill and write its output to a file. Change no file except
{results file} and a file that the skill itself writes. Run each shell
command alone, in its own call, with each folder written in full and no
shell variable.

{repository paragraph}

Invoke the skill {skill} with the Skill tool and these arguments:
{skill arguments}

Write its full output, with its verdict line as the last line, to
{results file}.

End with one line that says COMPLETE, FAILED, BLOCKED or NEED-INPUT and
gives the path of that file.
```

Read only the agent's last line and `{results file}`. An agent that ends without COMPLETE, or leaves no results file, stops the run at stage 2 with the stage verdict line `The agent for nq-review-prd did not finish.` Otherwise the stage verdict line is the last line of `{results file}`.

`Verdict: PASS` from `nq-review-prd` passes the stage. Any other result stops the run at stage 2. Then print the review from `{results file}` and `Edit {PRD file} to settle each finding, then run /nq-build {NNN} again.`

Done when stage 2 has passed or is skipped, or the run has stopped.

### Step 3: Approve the PRD

This step is stage 3. Ask one question with `AskUserQuestion`: approve `{PRD file}` for planning, or stop. The options are `Approve` and `Stop`.

On `Approve`, invoke `ngentiq:nq-prd-status {NNN} approved`. The stage passes when the skill prints the `## PRD status` block with `- New status: Approved`. Any other result stops the run at stage 3. On `Stop`, stop the run at stage 3 with the stage verdict line `Stopped by the user.` Without `AskUserQuestion`, print the question. Go to Step 9 with `Verdict: ERROR (question unanswered)`. A question with no answer ends the same way.

Done when the PRD is Approved, or the run has stopped.

### Step 4: Plan the units

This step is stage 4. Read `{status}` from `{PRD file}` again as Step 2 sets out. With `Implemented`, record stages 4, 5 and 6 as `skipped` and go to Step 7. Otherwise search the files `plans/*/handoff.md` for the frontmatter keys `prd` and `repository`. The `plans/` folder lies under the install root, which is the folder the session started in. With `plans.commit` set to `true` in `.ngentiq/config.yml`, it lies under the repository that the run changes. A plan folder names the PRD when both of these hold:

- The value of `prd`, read as a number, equals `{NNN}`.
- The value of `repository` is the full path of the repository that the run changes. A `handoff.md` with no `repository` key names the install root.

Take the first row that matches.

| Plan folders that name the PRD | Action |
|--------------------------------|--------|
| One | That folder is `{folder}`. Record stage 4 as `skipped`, and go to Step 5. |
| Several | Print `ERROR: Several plan folders name PRD {NNN}: {each folder}. Run /nq-work --plan on the one to build.` Go to Step 9 with `Verdict: ERROR (several plan folders)`. |
| None | Invoke `ngentiq:nq-implement {NNN} --plan-only`. |

`Verdict: PASS` from `nq-implement` passes the stage. Take `{folder}` from its printed line `/nq-work --plan {folder}`, which ends with `--repo {repo}` in a run with a target repository. Any other result stops the run at stage 4.

Done when `{folder}` is set, stages 4 to 6 are skipped, or the run has stopped.

### Step 5: Run the units

This step is stage 5. When `{status}` is `Approved`, invoke `ngentiq:nq-prd-status {NNN} in progress`. The move passes when the skill prints the `## PRD status` block with `- New status: In Progress`. Any other result stops the run at stage 5. `{plan name}` is the name of `{folder}`, such as `P-004-login-audit`. The units are built when both of these hold:

- The `status` key in the frontmatter of every unit file `{folder}/T-*.md` is `done`. `{folder}` lies under the folder that holds `plans/`, as Step 4 sets out.
- The file `tmp/nq-work/{plan name}/report.md` exists under the install root, and its last line is `Verdict: PASS`.

When the units are built, `nq-work` does not run. Otherwise invoke `ngentiq:nq-work --plan {folder}`. `Verdict: PASS` from `nq-work` passes the stage. Any other result stops the run at stage 5. Record stage 5 as `skipped` when neither skill ran, and as `PASS` when the move or `nq-work` passed.

Done when the PRD is In Progress and every unit is built or `nq-work` has passed, or the run has stopped.

### Step 6: Mark the PRD implemented

This step is stage 6. First run `git branch --show-current`. Read the Protected branch section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md`. When it prints a protected branch, as that section defines it, stop the run at stage 6 with the stage verdict line `{branch} is a protected branch.`, where `{branch}` is that output. Otherwise invoke `ngentiq:nq-prd-status {NNN} implemented`. The move passes when the skill prints the `## PRD status` block with `- New status: Implemented`. Any other result stops the run at stage 6.

Then commit the move on the work branch. `{PRD folder}` is the folder `docs/prd/{NNN}-{slug}/` that holds `{PRD file}`. When `git status --porcelain -- {PRD folder} docs/prd/INDEX.md` prints nothing, skip the commit. Otherwise run `git add {PRD folder} docs/prd/INDEX.md` in one call and `git commit -m '<message>'` in the next, with a conventional message. A failed command stops the run at stage 6, with git's last error line as the stage verdict line. The stage passes when the move passed and the commit is made or skipped.

Done when the PRD is Implemented and its change is committed or had nothing to commit, or the run has stopped.

### Step 7: Write the pull request text

This step is stage 7. Run `ngentiq:nq-generate-pr` in an agent. Spawn one general-purpose agent with the `Agent` tool and the name `pr-author`. The agent's kind of work is authoring, with the model and the effort that `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/models.md` gives for that kind. Send the prompt of Step 2, by the rules of that step. `{skill}` is `ngentiq:nq-generate-pr`, `{skill arguments}` are `--prd {PRD file} --run {run folder}`, and `{results file}` is `{results folder}/generate-pr.md`.

`{run folder}` is the run folder of the work stage, `tmp/nq-work/{plan name}/` under the install root, written as a full path. `{plan name}` is the name of `{folder}`, as in Step 5. After a skip of stages 4 to 6, `{folder}` is the one plan folder that names the PRD, found by the search of Step 4. Look for `{run folder}/report.md` with a file search. Leave `--run {run folder}` out of the arguments when no plan folder or several name the PRD, or when the search finds no report.

Read only the agent's last line and `{results file}`. An agent that ends without COMPLETE, or leaves no results file, stops the run at stage 7 with the stage verdict line `The agent for nq-generate-pr did not finish.` Otherwise the stage verdict line is the last line of `{results file}`. `Verdict: PASS` passes the stage. Then print the `Pull request text written to:` line of `{results file}`. Any other result stops the run at stage 7.

Done when `nq-generate-pr` has passed, or the run has stopped.

### Step 8: Open the pull request

This step is stage 8. Invoke `ngentiq:nq-open-pr` in this session, with no argument other than the `--repo {repo}` of a run with a target repository. The skill pushes only on the user's yes, which it reads from the user's messages or gets with one question, so it never runs in an agent. Take the first row below that matches its verdict line.

| Verdict line of `nq-open-pr` | Result of stage 8 |
|------------------------------|-------------------|
| `Verdict: PASS` | The stage passes. Print the `Pull request:` line that the skill printed |
| `Verdict: ERROR (declined)` or `Verdict: ERROR (cannot ask)` | Record stage 8 as `skipped`. Nothing was pushed, and the run goes on to Step 9 as a run whose stages passed |
| Any other line | Stop the run at stage 8, with that line as the stage verdict line |

Done when the pull request is open, stage 8 is skipped, or the run has stopped.

### Step 9: Print the result

Print this table, one row per stage. `{result}` is `PASS`, `skipped` or the stage verdict line. A stage that sent the run to this step with `Verdict: ERROR` shows its `ERROR:` line. A stage that the run did not reach is `not run`.

```
| Stage | Skill | Result |
|-------|-------|--------|
| 1 Write the PRD | nq-generate-prd | {result} |
| 2 Review the PRD | nq-review-prd | {result} |
| 3 Approve the PRD | nq-prd-status | {result} |
| 4 Plan the units | nq-implement | {result} |
| 5 Run the units | nq-prd-status, nq-work | {result} |
| 6 Mark the PRD implemented | nq-prd-status | {result} |
| 7 Write the pull request text | nq-generate-pr | {result} |
| 8 Open the pull request | nq-open-pr | {result} |
```

After a stopped run, print `Stopped at: stage {N} {stage name}`, `Stage verdict: {stage verdict line}` and `Resume with: {resume command}`, one per line. `{N}` and `{stage name}` come from the stopped stage's row. Print the verdict line last.

Done when the table, any stop lines and the verdict line are printed.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | Every stage passed or was skipped. A stage is skipped because its product exists. Stage 8 is skipped when the user declines the question of `nq-open-pr` or the session cannot ask it. |
| `FAIL` | A stage did not pass. The reason in parentheses is `stage {N}: {stage name}`, such as `FAIL (stage 2: Review the PRD)`. |
| `ERROR` | The run stopped on its argument, the PRD's state or a question. The reason in parentheses is `no argument`, `no git repository`, `PRD not found`, `several PRDs match`, `PRD file missing`, `PRD superseded`, `no status line`, `several plan folders` or `question unanswered`. A failed prerequisite prints this line after its `ERROR:` text. |

## Constraints

- **One change of its own.** The skill writes no file. Its one change is the commit of Step 6, made after the work stage. It commits nothing before the work stage. Every other change comes from a skill that it invokes or from an agent of Step 2 or Step 7, which writes its results file under `tmp/nq-build/`.
- **Verdict skills run in agents.** `nq-review-prd` and `nq-generate-pr` each run in a general-purpose agent, and Claude reads only the agent's last line and its results file. Run by hand, each runs in the person's session. Every skill that asks the user a question runs in this session.
- **Disk decides.** The skill keeps no state file. A stage whose product exists on disk is skipped, so a rerun resumes the run. Stages 7 and 8 always run. The person may act outside the session between stages, so Claude reads a stage's product from disk in the turn it speaks of it. A fact recalled from earlier in the run is not a reading.
- **First failure stops.** No stage runs after a stage that does not pass.
- **A push only through stage 8.** The skill itself pushes nothing and opens no pull request. Stage 8 invokes `nq-open-pr`, which pushes only on the user's yes and sends the text of stage 7 unchanged. The skill never merges a pull request.
