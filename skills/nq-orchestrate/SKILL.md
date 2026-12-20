---
name: nq-orchestrate
description: Run units, each by one agent in its own git worktree, check each agent's commit against its fence, merge it into the work branch and run the project's commands on the merged result.
when_to_use: Load it when nq-work runs its units, or to run named units of a plan folder or one described unit with its fence, and use nq-work for an ask that has no fence yet.
argument-hint: "--plan <folder> [T-NNN ...] | <requirement>; fence <paths> [--repo <folder>]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-orchestrate

This skill takes the units of a plan folder, or one described unit, and runs each unit by one agent in its own git worktree. Claude checks each agent's commit against the unit's fence, merges it into the work branch and runs the project's commands on the merged result. Claude makes each worktree itself, merges in the main checkout of the target repository and writes no part of the change.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `--plan <folder>` | Runs the `pending` units of the plan folder `plans/P-{NNN}-{slug}/`. |
| `T-NNN ...` | After `--plan <folder>`, runs only the named units. |
| `<requirement>; fence <paths>` | Runs one unit with no unit file. The text before the last `; fence ` is the requirement. The paths after it, separated by spaces or commas, are the fence. |
| `--repo <folder>` | The target repository of the run, as the Target repository section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` defines it. The default is the install root. The skill takes `--repo <folder>` out of the arguments before it reads the other arguments. |

`{folder}` is the folder after `--plan`. `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` defines the unit, the target repository `{repo}`, the plan folder with its setting `plans.commit`, the fence, the fix slice, the unit file, the states, the agent brief, the project commands, the run folder and the limits. The work branch is the branch checked out in the main checkout of `{repo}`. The steps write each git command as `git -C {repo} ...`. When `{repo}` is the install root, `git -C {repo}` may be left out.

## Prerequisites

1. The arguments start with `--plan` and a folder, or hold a requirement and `; fence ` with at least one path. Otherwise stop and print the block below. Print `Verdict: ERROR (no argument)` after the `ERROR:` text for an empty argument or a `--plan` with no folder. Print `Verdict: ERROR (no fence)` after it for a requirement with no `; fence ` part or no path.

```
ERROR: No units given, or the described unit has no fence.

Usage: /nq-orchestrate --plan <folder> [T-NNN ...] [--repo <folder>]
       /nq-orchestrate <requirement>; fence <paths> [--repo <folder>]

Examples:
  /nq-orchestrate --plan plans/P-012-billing-export/
  /nq-orchestrate --plan plans/P-012-billing-export/ T-003 T-004
  /nq-orchestrate rename the session helpers; fence src/hooks/session.ts
  /nq-orchestrate rename the session helpers; fence src/hooks/session.ts --repo packages/api
```

2. The project is a git repository, so `git rev-parse --show-toplevel` succeeds. With `--repo <folder>`, the command is `git -C <folder> rev-parse --show-toplevel`, and the path it prints is `{repo}`. Otherwise stop and print `ERROR: The project is not a git repository.` With `--repo`, print `ERROR: The folder <folder> is not a git repository.` in its place. Print `Verdict: ERROR (no git repository)` after the `ERROR:` text.
3. With `--plan`, the folder holds at least one unit file `T-{NNN}.md`. Otherwise stop and print `ERROR: The plan folder {folder} holds no unit file.` with the `Usage:` and `Examples:` lines of Prerequisite 1. Print `Verdict: ERROR (bad plan folder)` after the `ERROR:` text.
4. Every unit named after the folder has a unit file in the folder. Otherwise stop and print `ERROR: {folder} has no unit {T-NNN}.` with the `Usage:` and `Examples:` lines of Prerequisite 1. Print `Verdict: ERROR (unknown unit)` after the `ERROR:` text.

## Steps

### Step 1: Load the units

With `--plan`, read every unit file in `{folder}`. When `{folder}` holds `handoff.md`, compare its `repository` key with `{repo}`. A `handoff.md` with no `repository` key names the install root. When the two are not the same repository, stop and print `ERROR: The plan folder {folder} is for the repository {repository}, and this run changes {repo}.` and `Verdict: ERROR (wrong repository)`. The run's units are the named units, or every `pending` unit when none is named. A named unit whose `status` is not `pending` is not run. Its result row keeps its state with the note `not pending`. For each unit, `{unit}` is its number, such as `T-003`, and `{title}` is the title of its unit file. Take the first row that matches.

| `plans.commit` | `{unit file}` | Fence | Requirement |
|----------------|---------------|-------|-------------|
| `true` | The unit file's path | The paths of its Scope table and its unit file, as the Unit file section of `units.md` sets out | Its Description and its Acceptance criteria |
| Anything else | `none`, because no agent changes a unit file | The paths of its Scope table | Its Description, its Acceptance criteria and its Notes |

For a described unit, `{unit}` is `ask` and `{unit file}` is `none`. `{title}` is a name of two to five words that Claude writes for the requirement, such as `billing csv export`. The requirement and the fence come from the arguments.

Read `.ngentiq/config.yml`, which also gives `plans.commit` for the table above. A missing file or key leaves `project.test_command` empty, `verification.check_commands` empty and `plans.commit` at `false`. Read `{verification_max}`, the limit of fix slices per unit, from `sdlc_pipeline.cycle_limits.verification_max` by the Limits section of `units.md`.

Set the names that Step 3 builds each worktree from.

| Name | Value |
|------|-------|
| `{worktree root}` | The full path of `.claude/worktrees` under the install root. When `worktrees.path` in the install root's `.ngentiq/config.yml` names another folder, `{worktree root}` is that folder. A relative path there is taken from the install root. |
| `{repository name}` | The last part of `{repo}`'s path. |
| `{run name}` | With `--plan`, the name of `{folder}`, such as `P-012-billing-export`. For a described unit, the slug that the Run folder section of `units.md` makes from `{title}`. |

Done when each unit of the run has its fence, its requirement and its `depends-on` list, and the commands, `plans.commit`, `{verification_max}` and the three names are set, or the run has stopped.

### Step 2: Check the work branch

Run `git -C {repo} branch --show-current`. Empty output is a detached HEAD. Stop and print `ERROR: HEAD is detached. Check out a branch.` and `Verdict: ERROR (detached HEAD)`. Read the Protected branch section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md`, which defines a protected branch. On a protected branch `{branch}`, stop and print `ERROR: {branch} is a protected branch. Switch to a work branch.` and `Verdict: ERROR (protected branch)`.

Run `git -C {repo} status --porcelain -- {fence paths}` once, where `{fence paths}` is every fence path of every unit of the run. Any output means uncommitted changes inside a fence. Stop and print `ERROR: Uncommitted changes in a fence:` with that output, then `Verdict: ERROR (uncommitted fence changes)`. No agent starts before this step passes.

Done when the work branch is named and is not protected, and no fence path has an uncommitted change, or the run has stopped.

### Step 3: Start the units that can start

Check each unit of the run that has not started. Take the first row that matches.

| Unit | Action |
|------|--------|
| A `depends-on` unit is `failed` or `skipped` | Set the unit to `skipped` by Step 8. |
| Every `depends-on` unit is `done`, and none is still in Steps 4 to 7 | The unit can start. |
| A `depends-on` unit is not in the run and is `pending`, or stays `pending` with the note `waits on` | The unit stays `pending`. Its result row gets the note `waits on {T-NNN}`, which names that `depends-on` unit. |
| Any other unit | Wait for its `depends-on` units to end. |

Spawn every unit that can start in one turn, with at most five agents running at once. Start a queued unit when a running agent ends.

Just before each spawn, run `git -C {repo} rev-parse HEAD`. Its full output is the unit's `{base}`. Then make the agent's worktree. `{n}` counts the agents of the unit from 1. The unit branch `{branch}` is `nq-unit/{run name}-{unit}-{n}`, and `{worktree path}` is `{worktree root}/{repository name}/{run name}-{unit}-{n}`. An earlier run may have left that name behind. Run `git -C {repo} branch --list {branch}`, which exits 0 and prints the branch only when it exists. When it prints the branch, or a file search for `{worktree path}/*` finds a file, take the next `{n}` and check again. Do not list the worktree path with `ls`, which fails on a missing folder and shows the person a failed command. Run `git -C {repo} worktree add -b {branch} {worktree path} {base}`. When that command fails, start no agent and set the unit to `failed` by Step 8, with git's last error line as the note.

Spawn one agent per unit with the `Agent` tool and `subagent_type: "general-purpose"`. Set no `isolation`, because the worktree exists already. The agent's kind of work is execution. Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/models.md` and pass the model and the effort that it gives for that kind. Name the agent `{unit}-{n}`, such as `T-003-1`. The prompt is the Agent brief of `units.md`, filled in by its placeholder table with `{base}` as the base commit and `{worktree path}` as the worktree.

Go to Step 4 for each agent that reports. Return to this step each time a unit ends.

Done when every unit of the run is `done`, `failed` or `skipped`, or stays `pending` with the note `waits on`.

### Step 4: Read the agent's report

`{worktree path}` and `{branch}` are the worktree and the unit branch that Step 3 made for the agent. Record each command that the agent's report lists as not run. The unit's result row names each one in its note.

Take the first row that matches.

| Report | Action |
|--------|--------|
| No report | Set the unit to `failed` by Step 8, with the note `no report`. |
| FAILED or BLOCKED | Set the unit to `failed` by Step 8, with the report's reason as the note. |
| NEED-INPUT that asks only for paths outside the fence, and names each one | Widen the fence, as the paragraphs below this table set out. |
| Any other NEED-INPUT | Set the unit to `failed` by Step 8, with the report's question as the note. Do not answer the question. |
| COMPLETE, and `git -C {repo} rev-list {base}..{branch}` prints nothing | Set the unit to `failed` by Step 8, with the note `no commit`. |
| COMPLETE | Go to Step 5. |

A unit that this table sends to Step 8 may hold a merge commit from an earlier agent. Undo every merge of the unit first, as Step 7 sets out.

An agent whose change needs a path outside its fence, such as a test that the change breaks, changes no such path and reports NEED-INPUT with each path. The paths that the report asks for are those it says must change. A path that it names and says needs no change is not asked for. Widen the fence only when every check below holds. Otherwise set the unit to `failed` by Step 8, with the paths and the check that failed as the note.

- Each path lies inside `{repo}` and is no unit file and no `handoff.md`.
- No other unit of the run that is `pending` or still in Steps 3 to 7 holds the path in its fence.
- Fewer than `{verification_max}` fix slices have run for the unit. A widened fence counts as one fix slice of the unit.

Then add the paths to the unit's fence. For a planned unit, also add each path to the Scope table of its unit file with Edit. With `plans.commit` set to `true`, commit that file with `git -C {repo} add {unit file}` and `git -C {repo} commit -m 'chore: widen the fence of {unit}'`. The unit's result row gets the note `fence widened: {paths}`.

Then let the same agent finish. Send it one message with the `SendMessage` tool, addressed to its name `{unit}-{n}`. The message holds the widened fence in full and the line `Finish the unit in the same worktree, and end with your report.` The agent keeps its worktree, its branch and its `{base}`. In Claude Code the tool may be listed without its parameters. Load it then, before the call. When the session has no such tool, or the message does not reach the agent, start one new agent as a fix slice by Step 7, with the widened fence. Its `Failure:` line holds the earlier agent's report word for word. Go to this step again when the agent reports.

Done when the unit is set to go to Step 5, or an agent is finishing the unit with a widened fence, or every merge of the unit is undone and the unit is set to go to Step 8, or the run has stopped.

### Step 5: Check the fence

Run `git -C {repo} diff --name-only {base}...{branch}`. Every path it lists must be a path of the unit's fence. A fence path that names a folder covers every path under it.

For a planned unit with `plans.commit` set to `true`, also run `git -C {repo} diff {base}...{branch} -- {unit file}`. The diff must change the `status` line to `done` and nothing else. When `status` is already `done` at `{base}`, as for a fix slice after a merge, the diff must be empty. Without that setting the step makes no unit file check.

When every check holds, go to Step 6. A failed check goes to Step 7, with the paths outside the fence or the unit file diff as the failure.

Done when the fence check has passed or its failure is recorded for Step 7.

### Step 6: Merge and run the commands

Merge one unit at a time. Run `git -C {repo} merge --no-ff -m 'merge: {unit} {title}' {branch}`, with each `'` left out of `{title}`. When the merge exits non-zero, run `git -C {repo} rev-parse -q --verify MERGE_HEAD`. When that command succeeds, run `git -C {repo} merge --abort`. Then go to Step 7, with the merge output, such as the conflicted paths, as the failure. After a merge, `{merge commit}` is the full output of `git -C {repo} rev-parse HEAD`.

The commands run once for a batch of merges, and not once for each merge. `{batch base}` is the full output of `git -C {repo} rev-parse HEAD` just before the first merge of the batch. Units that Step 3 spawned in the same turn belong to one batch. So before the first merge of a batch, wait until every agent that was spawned in the same turn as this unit's agent has reported, whatever its report says. Merge nothing while one of them still runs. Take each report through Step 4 and Step 5 as it arrives. A unit that waits on a widened fence or on a fix slice of its own does not hold the batch up, and joins a later one. After each merge, look for every other agent of the run that has reported and whose unit waits for its merge. Take each such unit through Step 4 and Step 5, and merge each one that passes Step 5 in the same way. A unit whose merge fails leaves the batch and goes to Step 7 on its own. The batch is every unit merged since the commands last ran. Two units that wait for a merge at the same time ran side by side, so by the Planning rules of `units.md` their fences share no path. With no other unit waiting, the batch is the one unit.

Then run the commands by the Project commands section of `units.md`, with `{batch base}` as `{since}`. Run `project.test_command` first. Then run each `verification.check_commands` entry. Record each command's exit code, or `skipped`, `not run` or `not configured`, as that section sets out.

Take the first row that matches.

| Result | Action |
|--------|--------|
| A command exited non-zero | Go to Step 7, with that command and the lines of its output that the Project commands section names, word for word, as the failure. With several units in the batch, the failure belongs to the batch. |
| Every command exited 0, was skipped, was not run or is not configured | Every unit of the batch is `done`. Go to Step 8 for each. |

Done when every unit of the batch is `done`, or the failure is recorded for Step 7.

### Step 7: Run a fix slice

Count the fix slices of the unit. While fewer than `{verification_max}` have run, run one fix slice. Run `git -C {repo} rev-parse HEAD` and take its output as the new `{base}`. Make one worktree and spawn one agent as Step 3 sets out, from the current work branch tip. The fix agent's kind of work is execution too. Its prompt is the unit's filled Agent brief with its `Failure:` line. That line's `{failure}` is the failure that Step 5 or Step 6 recorded, word for word. When the failure comes from Step 5 or from a failed merge, the `Failure:` line also names the earlier agent's branch `{branch}` and its commit, which the fix agent reads with `git -C {worktree path} show`. Go to Step 4 when the fix agent reports.

A failure of the commands after a batch of several units belongs to the whole batch, because no command says which merge caused it. One fix slice then serves the batch. It counts as a fix slice of each unit of the batch. Its agent gets the filled Agent brief of the unit that was merged last, with every fence path of every unit of the batch as its fence. Its `Failure:` line also names the merge commit of each other unit of the batch. Step 5 checks its commit against that joined fence, and Step 6 merges it and runs the commands for the same batch.

When `{verification_max}` fix slices have run, a failed check ends the unit. Undo every merge of the unit, then set the unit to `failed` by Step 8, with the last failure as the note. For a batch of several units, that holds when any unit of the batch has `{verification_max}` fix slices behind it. Undo every merge of the batch then, and set each unit of the batch to `failed`.

To undo every merge of the unit, run `git -C {repo} revert -m 1 --no-edit {merge commit}` for each merge commit of the unit, newest first. A unit with no merge commit has nothing to undo. On a revert conflict, run `git -C {repo} revert --abort`, then stop and print `ERROR: Reverting {merge commit} conflicted.` and `Verdict: ERROR (revert conflict)`. After one or more reverts, run the commands again as the third paragraph of Step 6 sets out, with the commit before the first reverted merge as `{since}`, and record their results as their last run. Their result sends the unit to no further fix slice.

Done when a fix agent is running, or every merge of the unit is reverted with the commands run again after any revert and the unit is set to `failed`, or the run has stopped.

### Step 8: End the unit

With `plans.commit` set to `true`, the agent writes `done` in its own commit. For a planned unit set to `failed` or `skipped`, set its `status` line in the unit file to that state with Edit. Then run `git -C {repo} add {unit file}` and `git -C {repo} commit -m '<message>'` with a conventional message, such as `chore: mark T-003 failed`.

Without that setting, set the `status` line in the unit file of a planned unit to its state with Edit, whether the state is `done`, `failed` or `skipped`, and make no commit. A unit is `done` here only when Step 6 said so.

A unit with no unit file keeps its state in its result row only.

Remove each worktree of the unit's agents with `git -C {repo} worktree remove {worktree path}`. Delete each merged branch with `git -C {repo} branch -d {branch}`. A branch that was not merged is kept, and the result row names it. When git refuses a removal or a deletion, report the path or branch in the result row. Do not force it.

Return to Step 3.

Done when the unit's state is in its unit file or in its result row, and each of its worktrees and merged branches is removed or reported.

### Step 9: Print the result

Print one table row per unit of the run, in unit order. Then print one row per command, with the exit code of its last run, or `skipped`, `not run` or `not configured`.

```
| Unit | State | Merge commit | Note |
|------|-------|--------------|------|
| {unit} | {done, failed, skipped or pending} | {merge commit, or none} | {note, each command the agent could not run, kept branch, refused removal, or empty} |

| Command | Exit code |
|---------|-----------|
| {command} | {exit code, skipped, not run or not configured} |
```

A reverted unit shows `none` as its merge commit. Print the verdict line last.

Done when both tables and the verdict line are printed.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | Every unit of the run is `done`. The last run of every command exited 0, was skipped or was not run, or the command is not configured. |
| `FAIL` | The run finished, and a `PASS` condition does not hold. The parentheses name each unit that is not `done` with its state, such as `FAIL (T-003 failed, T-004 skipped)`. They also name each command with a non-zero exit on its last run. |
| `ERROR` | The run stopped. The reason goes in parentheses: `no argument`, `no fence`, `no git repository`, `bad plan folder`, `unknown unit`, `wrong repository`, `detached HEAD`, `protected branch`, `uncommitted fence changes` or `revert conflict`. A failed prerequisite prints this line after its `ERROR:` text. |

## Constraints

- **Claude writes no part of the change.** Agents write the change in their own worktrees. Claude's own commits are merges and reverts. With `plans.commit` set to `true`, they are also the `failed` and `skipped` states and a widened fence in a unit file.
- **No push and no rewrite.** Never push, tag, rebase or force anything.
- **One merge at a time.** Merge one unit, and only then the next. The commands run once after the last merge of a batch, and no unit of a later batch is merged before they have run.
- **A fence widens only for paths.** Claude widens a fence only by Step 4, for paths that the unit's agent named. It answers no other question of an agent.
- **Exit codes decide.** A command's exit code from this run outranks every agent's report.
- **General-purpose agents.** Every agent the run spawns is a general-purpose agent in its own worktree, which Claude makes with `git worktree add` before the spawn.
- **One command per shell call.** Claude follows the paragraph that replaces `{shell rule}` in the Agent brief section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md`. Read it there. A command taken from `.ngentiq/config.yml` runs as configured. When `shell.one_command_rule` in `.ngentiq/config.yml` is `false`, this rule is off. Claude then does not apply that paragraph and leaves the `{shell rule}` paragraph out of each Agent brief.
