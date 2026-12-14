---
name: nq-retro
description: Review the management of a finished multi-agent run and propose one adjustment for each defect it finds.
disable-model-invocation: true
argument-hint: "<reopened|missed-checkpoint|scope-breach> [run-folder] [--branch <branch>]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-retro

This skill reviews the management of a finished multi-agent run, for a trigger the user names. Claude writes one proposed adjustment for each defect to a retro file under `tmp/retro/`. Claude never grades the code and never applies an adjustment.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `trigger` | The reason for the retro. It is required and comes first. `reopened` means work reported done was opened again. `missed-checkpoint` means a checkpoint was skipped or held late. `scope-breach` means work went outside its assigned scope. |
| `run-folder` | A project folder that holds the run's files, such as worker results, validations and plans. The default is no folder. |
| `--branch <branch>` | The run's branch. The default is the current branch, as `git rev-parse --abbrev-ref HEAD` prints it. |

## Prerequisites

1. `$ARGUMENTS` starts with a token. Otherwise stop and print:

```
ERROR: No trigger specified.

Usage: /nq-retro <reopened|missed-checkpoint|scope-breach> [run-folder] [--branch <branch>]

Examples:
  /nq-retro reopened tmp/nq-work/20261128-billing-export
  /nq-retro missed-checkpoint --branch feature/billing-export
  /nq-retro scope-breach tmp/nq-work/20261128-billing-export --branch feature/billing-export
```

2. The first token is `reopened`, `missed-checkpoint` or `scope-breach`. Otherwise stop and print `ERROR: Unknown trigger {token}.` with the `Usage:` and `Examples:` lines of Prerequisite 1.
3. After the trigger, `$ARGUMENTS` holds at most one run folder and at most one `--branch <branch>`, and nothing else. A `--branch` with no branch after it fails this check. Any other token that starts with `--` also fails it. On a failed check, stop and print `ERROR: Unexpected argument {token}.` with the `Usage:` and `Examples:` lines of Prerequisite 1.
4. The run folder, when the user names one, holds at least one file. List the files that match `{run-folder}/**` to check it. Otherwise stop and print `ERROR: Run folder {run-folder} does not exist or holds no file.` with the `Usage:` and `Examples:` lines of Prerequisite 1.
5. A branch named with `--branch` names a commit, so `git rev-parse --verify {branch}` succeeds. Otherwise stop and print `ERROR: Branch {branch} does not name a commit.` with the `Usage:` and `Examples:` lines of Prerequisite 1.
6. No agent of the run is still working. When an agent of the run has neither reported nor ended, stop and print `ERROR: The run is still going. Start /nq-retro after its last agent reports or ends.`

## Steps

### Step 1: Set the inputs

Take the trigger, the run folder and the branch from `$ARGUMENTS`. With no `--branch`, the branch is the output of `git rev-parse --abbrev-ref HEAD`. When that command fails, the project is not a git repository or has no commit. The run then has no branch, and Step 2 skips the git evidence.

Build a slug from the last segment of the run folder. With no run folder, build it from the branch name. With neither, the slug is `retro`. Write the slug in lowercase, and replace each run of characters other than letters and digits with one hyphen. Trim hyphens from both ends. Cut the slug to at most 50 characters at the end of the last whole word. The retro file `{retro-file}` is `tmp/retro/{YYYYMMDD}-{slug}.md`, where `{YYYYMMDD}` is today's date. Read `{retro-file}` with the Read tool. When it exists, Step 6 replaces it.

Done when the trigger, the run folder or its absence, the branch or its absence and `{retro-file}` are set.

### Step 2: Gather the evidence

The evidence is the run folder, the git history of the branch and the conversation. Claude reads the evidence and never reconstructs the run from memory.

- List the files of `{run-folder}/**` and read each one.
- With a branch, run `git log --date=iso --format=%h%x09%ad%x09%s --max-count=200 {branch}`. Take the run's commits from that list by their dates and by the names the run folder or the conversation gives them.
- With a branch, run `git show --stat {commit}` for each run commit whose changed files matter to the trigger.
- With no branch, run no git command.
- Read the conversation for the run's spawns, the agents' reports, the user's rulings and the questions put to the user.

Record each piece of evidence with its `path:line` or its commit id. Use git only to learn what happened and in what order, never to grade a change.

The evidence may leave open which run the retro covers. This happens with several runs in the conversation and no named run folder. In that case Claude asks the user one question with `AskUserQuestion` that names each candidate run, and waits. With no answer, stop and print `ERROR: The run to review is not settled.` with the `Usage:` and `Examples:` lines of Prerequisite 1.

Done when the run is settled and its evidence is read, or the run has stopped.

### Step 3: Confirm the trigger

Find evidence that the named trigger happened in this run.

| Trigger | What the evidence shows |
|---------|-------------------------|
| `reopened` | Work reported done was opened again. A fix commit after the commit or report that called the work done counts. So does a defect found after the run's close, or work sent back by the user. |
| `missed-checkpoint` | The checkpoint where the user looks at live results was skipped or deferred. It may also have been found missing only after the work was called done. |
| `scope-breach` | A worker changed a file outside the files it was given. An agent of the run took an action that the user did not order. |

When no evidence shows the trigger, write no retro file and print the block below. Then stop. Claude never invents a defect to justify a review.

```
Retro not run
- Trigger: {trigger}
- Finding: the evidence shows no {trigger} in this run.
```

Done when one piece of evidence shows the trigger, or the block above is printed.

### Step 4: Review how the run was managed

Review the run only in the areas below.

- **Delegation.** The manager handed work to named workers and stayed out of the code. Each worker's brief gave its goal, its scope, its limits and the form of its report. Two workers never changed the same file.
- **Validation.** Each validator saw the ask and the repository, and never the workers' reports. Validators tested the points where the workers' pieces meet. They did not repeat a check that a worker had already passed.
- **Checkpoint.** The user looked at live results before the work was called done. A model's pass never stood in for that look.
- **Reporting.** Every worker ended with its report and the evidence its brief asked for. No work was reported done before its tests ran. No question went to the user that a file could answer. The manager never learned of a stopped worker only from its silence.

State each defect in one plain sentence, such as "Two workers changed the same file." Give each defect its area and its evidence as a `path:line` or a commit id. A defect that only the conversation shows goes in the Unproven list, with the conversation's words quoted exactly.

The code is out of scope. Claude does not grade the diff or run the tests, because `nq-validate` checks a change against its ask. Blame and design critique are also out of scope. A defect names a step of the run, never a person.

Done when every defect has its area and its evidence, or sits in the Unproven list.

### Step 5: Propose the adjustments

Write one adjustment for each defect in the Defects list, in one sentence. The adjustment names the file it would change, such as a skill or an instruction file. It also names the strongest check that could hold it, tried in this order: a test, a hook, instruction text. A defect in the Unproven list gets no adjustment.

Claude applies no adjustment. A change to a skill, an instruction file or a setting is a separate decision for the user.

Done when every defect in the Defects list has one adjustment with its file and its check.

### Step 6: Write the retro file

Write `{retro-file}` with the Write tool, in the layout of `${CLAUDE_SKILL_DIR}/retro-template.md`. Fill the template as follows.

- `{slug}`, `{YYYYMMDD}` and `{trigger}` come from Step 1.
- The `Evidence read:` line lists each source that Step 2 read. With no branch, the line also says `git evidence skipped: not a git repository or no commit`.
- Each entry under Defects takes its defect, area and evidence from Step 4, and its adjustment, file and check from Step 5.
- Each entry under Unproven takes its defect and the quoted words from Step 4.

Write `none` under a heading that has no entry.

Done when `{retro-file}` exists and follows the layout.

### Step 7: Print the result

Print the block below.

```
Retro finished
- Trigger: {trigger}
- Retro file: {retro-file}
- Defects: {defect count}
- Unproven: {unproven count}
```

Done when the block is printed.

## Constraints

- **Management, never code.** The review covers how the run was managed. Claude never grades, edits or tests the code.
- **Propose, never apply.** Claude edits no skill, instruction file or setting. The only file the run writes is `{retro-file}`.
- **Evidence or nothing.** A defect in the Defects list has a `path:line` or a commit id. Claude invents no defect.
- **Ask only what the evidence leaves open.** Claude puts no question to the user that the run folder, the git history or the conversation answers.
- **Plain output.** No line in `{retro-file}` names the tool that wrote it.
