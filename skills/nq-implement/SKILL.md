---
name: nq-implement
description: Cut a PRD, a feature plan or an ask into a plan folder of unit files and a hand-off file, then hand the folder to nq-work.
when_to_use: Load it for a PRD, a feature plan or an ask too large for one build-test cycle, and use nq-work for an ask that fits one cycle.
argument-hint: "<PRD number | --prd NNN | PRD folder | plan.md path | ask> [--plan-only] [--repo <folder> ...]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-implement

This skill takes a PRD, a feature plan or an ask and writes a plan folder of unit files and one hand-off file. For work in several repositories it settles the contract between them first and writes one plan folder per repository. It then hands each folder to `nq-work`, and it runs no unit itself, changes no source file and commits nothing.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `<PRD number>` | Digits only, such as `17`. It selects the PRD in the folder `docs/prd/{NNN}-{slug}/`. |
| `--prd NNN` | The same as a PRD number. |
| `<PRD folder>` | A path of the form `docs/prd/{NNN}-{slug}/`. A PRD file path `docs/prd/{NNN}-{slug}/{slug}.md` selects the same PRD. |
| `<plan.md path>` | A path that ends in `plan.md`, which names a feature plan. |
| `<ask>` | The change to make, in the user's words. Any text that the other rows do not match is an ask. |
| `--plan-only` | Writes the plan folder and prints the `nq-work` command in place of invoking `nq-work`. |
| `--repo <folder>` | The target repository of the run, as the Target repository section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` defines it. The default is the install root. Give it once per repository. Two or more repositories make the run a run across repositories. |

`${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` defines the unit, the target repository `{repo}`, the run across repositories, the plan folder with its setting `plans.commit`, the unit file, the states, the hand-off file and the planning rules. In a run with a target repository, every skill that this skill invokes gets `--repo {repo}` as its last argument.

A run across repositories has no single `{repo}`. In such a run `{repository}` is the full path of one of its repositories. Each `nq-work` call gets `--repo {repository}` with the repository of its plan folder, and `nq-review-prd` gets no `--repo`. The paragraphs that start with "In a run across repositories" say what else such a run does differently. Every other line of the steps holds for it as written.

## Prerequisites

1. The arguments hold a source once `--plan-only` and each `--repo <folder>` are taken out. A `--prd` is followed by digits only. Otherwise stop and print the block below. Print `Verdict: ERROR (no source)` after the `ERROR:` text.

```
ERROR: No source given.

Usage: /nq-implement <PRD number | --prd NNN | PRD folder | plan.md path | ask> [--plan-only] [--repo <folder> ...]

Examples:
  /nq-implement 17
  /nq-implement docs/prd/017-login-audit/
  /nq-implement plans/P-004-rate-limiting/plan.md --plan-only
  /nq-implement add rate limiting to the API routes
  /nq-implement 17 --repo services/billing
  /nq-implement show the rate limit on the account page --repo services/api --repo apps/web
```

2. With `--repo <folder>`, the folder is a git repository, so `git -C <folder> rev-parse --show-toplevel` succeeds. The path that the command prints is `{repo}`. Otherwise stop and print `ERROR: The folder <folder> is not a git repository.` Print `Verdict: ERROR (no git repository)` after the `ERROR:` text. With several `--repo`, run the command once per folder. Two folders for which it prints the same path are one repository. The run is a run across repositories when two or more repositories remain.

## Steps

### Step 1: Classify the source

Take `--plan-only` and each `--repo <folder>` out of the arguments and note them. Take the first row of the table that matches the rest.

| Rest of the arguments | `source_kind` |
|-----------------------|---------------|
| Digits only, or `--prd` with digits | `prd` |
| A `docs/prd/{NNN}-{slug}/` path, with or without the ending slash | `prd` |
| A `docs/prd/{NNN}-{slug}/{slug}.md` path | `prd` |
| A path that ends in `plan.md` | `feature-plan` |
| Anything else | `ask` |

For a PRD number, pad the digits with leading zeros to three digits as `{NNN}`. List the files that match `docs/prd/{NNN}-*/*`. The folders that hold them are the matching folders. With no match, stop and print `ERROR: No PRD folder matches docs/prd/{NNN}-*/.` and `Verdict: ERROR (PRD not found)`. With several matches, stop and print `ERROR: Several PRD folders match docs/prd/{NNN}-*/: {each matching folder}.` and `Verdict: ERROR (several PRDs match)`. With one match, that folder is the PRD folder.

For a PRD folder, and for the folder that holds a PRD file path, `{NNN}` and `{slug}` come from the folder's name. The PRD file `{PRD file}` is `docs/prd/{NNN}-{slug}/{slug}.md`. The run stops when the PRD folder does not exist or holds no `{slug}.md`. Print `ERROR: {path} holds no PRD file.` and `Verdict: ERROR (PRD not found)`. `{path}` is the path that the user gave or the matching folder.

A `plan.md` path that does not exist stops the run. Print `ERROR: The feature plan {path} does not exist.` and `Verdict: ERROR (plan not found)`.

Set the hand-off keys as the Hand-off file section of `units.md` defines them.

| `source_kind` | `source` | `prd` | The ask |
|---------------|----------|-------|---------|
| `prd` | `{PRD file}` | `{NNN}` | `Build the PRD {PRD file}.` |
| `feature-plan` | The `plan.md` path | empty | `Build the feature plan {path}.` |
| `ask` | `ask` | empty | The rest of the arguments, word for word |

For every source, `repository` is the full path of `{repo}`.

In a run across repositories, the source lies under the install root. Read a PRD or a `plan.md` path there, whatever the repositories hold. Step 7 sets the hand-off keys of each plan folder in place of the table above.

Done when `source_kind`, `source`, `prd`, `repository`, the ask and the plan-only flag are set, or the run has stopped.

### Step 2: Gate the PRD

Run this step only when `source_kind` is `prd`. Read `{PRD file}` and check its first `**Status**:` line, with spaces trimmed and case ignored.

- When the status is `Approved` or `In Progress`, skip `ngentiq:nq-review-prd` because the PRD is already reviewed and approved.
- For any other status, or when no `**Status**:` line exists, invoke `ngentiq:nq-review-prd` with the Skill tool and `{PRD file}` as its argument. Read its `Verdict:` line. On any verdict other than `PASS`, or with no `Verdict:` line, print the review's findings. Stop with `Verdict: FAIL (PRD review)`, and write no file.

Read every row of section 3.2 Functional Requirements of `{PRD file}`. Take each row's id, such as `FR-001`, with its requirement, its priority and its acceptance criteria.

Done when the PRD is already approved or the review passed and every functional requirement is taken, the run has stopped, or `source_kind` is not `prd`.

### Step 3: Choose the plan folder

The `plans/` folder lies where the Plan folder section of `units.md` sets it. That is under the install root, or under `{repo}` with `plans.commit` set to `true`. For a feature plan, the plan folder `{folder}` is the folder that holds the `plan.md`. A folder that does not have the form `plans/P-{NNN}-{slug}/` stops the run. Print `ERROR: The feature plan {path} is not in a plan folder of the form plans/P-{NNN}-{slug}/.` and `Verdict: ERROR (plan not found)`. For a PRD, `{folder}` is the folder of `plans/` whose `handoff.md` has `prd` set to `{NNN}` and `repository` set to `{repo}`, when one such folder exists. A `handoff.md` with no `repository` key names the install root. Several such folders stop the run. Print `ERROR: Several plan folders name PRD {NNN}: {each folder}.` and `Verdict: ERROR (several plan folders)`. For any other source, and for a PRD with no such folder, find the plan folders with a file search for `plans/P-*/*`. A missing `plans/` folder gives no match, which is no failure, so do not use `ls`, which fails on a missing folder and shows the person a failed command. Take the plan number `{plan number}` and the slug `{slug}` by the rule of Step 6 of `${CLAUDE_PLUGIN_ROOT}/skills/nq-plan-feature/SKILL.md`. For a PRD, `{slug}` is the PRD folder's slug. For an ask, write a title of a few words from the ask and make `{slug}` from it. `{folder}` is then `plans/P-{plan number}-{slug}/`.

Read each unit file of the form `T-{unit number}.md` that `{folder}` holds. `{unit number}` is three digits. Every `done` unit stays. When a unit file in another state exists, ask the user one question with `AskUserQuestion`: replace every unit file in another state, or stop. Record the files to replace on the first answer. Stop with `Verdict: ERROR (stopped at existing units)` on the second answer. Without `AskUserQuestion`, print the question and stop with `Verdict: ERROR (question unanswered)`. A declined question also stops the run with that verdict.

In a run across repositories, skip this step. Step 7 gives each repository a new plan folder, so no unit file is there to replace.

Done when `{folder}` is set and any replacement is approved, the run is a run across repositories, or the run has stopped.

### Step 4: Read the source and the code

Read the source yourself, with no agent. For a PRD, read `{PRD file}` in full. For a feature plan, read the `plan.md` in full. For an ask, read the ask. Read each `done` unit file of `{folder}` too.

Then find the code that the source touches. List folders, search the file text and read the files that each requirement or build step changes. Read each file that a unit will modify or delete. Search for each name that the work changes or removes, and note each test, each generated file and each file list that the change breaks. The Planning rules of `units.md` put those files into a fence.

In a run across repositories, do this in each repository, and name each file by its full path.

For an ask, clarify it now, before any unit is cut. Find each open point that changes the work, such as the scope, a choice between two designs or the expected output. One example is a new function beside others that all trim their input, where the ask does not say whether the new one trims. Ask the user about each open point with `AskUserQuestion`, one question at a time. Ask nothing that the code answers, and nothing that the ask already answers, as an ask that `nq-work` clarified and handed over does. Record each answer as a clarification of the ask. The clarifications go into the `# Ask 1` section of `handoff.md` in Step 7, under the ask. Without `AskUserQuestion` and with an open point, print the question and stop with `Verdict: ERROR (question unanswered)`. A declined question also stops the run with that verdict. A PRD and a feature plan are reviewed documents, and this paragraph does not apply to them.

For a PRD, also read any Open Questions section in `{PRD file}` and any rulings the user gave in the conversation on those questions. Record each ruling as a clarification under `# Ask 1` of `handoff.md` in Step 7, under `Build the PRD {PRD file}.`, so every unit and `nq-work` validation honors those rulings.

Done when every existing file that a unit will name has been read, and an ask has no open point left, or the run has stopped.

### Step 5: Settle the contract

Run this step only in a run across repositories. Read the code on each side yourself, with no agent. In each repository, read the code that provides something another repository uses, and the code that uses something another repository provides.

Then write down the contract between the repositories. A part of the contract is one interface, endpoint, message, file format, name or version that one repository provides and another uses. Give each part these four things:

- A name, such as `GET /limits`.
- Its exact shape, such as the method, the path, each request field and each response field with its type.
- The repository that provides it.
- Each repository that uses it.

The contract holds each part as the code is to stand after the run, whether the part exists today or a unit builds it.

A point of the contract is open when neither the code nor the source settles it, such as the name of a new field. Ask the user about each open point with `AskUserQuestion`, one question at a time. Ask nothing that the code or the source answers. Write each answer into the contract. Without `AskUserQuestion` and with an open point, print the question and stop with `Verdict: ERROR (question unanswered)`. A declined question also stops the run with that verdict. The run writes no unit file before the contract is settled.

Then order the repositories. A repository that provides a part of the contract comes before each repository that uses that part. Where that rule gives no order, as when two repositories each provide a part to the other, keep the order of the `--repo` arguments.

Done when the contract holds every part with its name, its shape, its provider and its users, no point is open and the repositories are ordered, or the run has one repository, or the run has stopped.

### Step 6: Cut the units

Cut the work into units that obey the Planning rules section of `units.md`. Give each unit a title, a Description, a Scope table, acceptance criteria and a `depends-on` list. A `done` unit already in `{folder}` counts toward the plan, and no new unit repeats its work.

With a PRD, give each unit the requirement ids that it serves in `requirements`. Every functional requirement from Step 2 is in the `requirements` of one or more units, `done` units included. An uncovered requirement stops the run before any file is written. Print `ERROR: No unit covers {each uncovered id}.` and `Verdict: FAIL (requirements not covered)`.

In a run across repositories, cut the units of each repository as a set of its own. Each unit changes one repository, and the paths of its Scope table are relative to that repository. The Planning rules hold inside each set, and no `depends-on` entry names a unit of another repository. The order of Step 5 stands in for such an edge, because a repository's whole set runs before the next repository's. A unit that builds or uses a part of the contract quotes that part, as the Hand-off file section of `units.md` sets out. A repository with no unit gets no plan folder and no `nq-work` run. Print `No unit changes {repository}.` for it.

Done when every unit has its parts, the set obeys the Planning rules, and every functional requirement is covered, or the run has stopped.

### Step 7: Write the plan folder

Delete each unit file recorded for replacement in Step 3. With `plans.commit` set to `true`, run `git ls-files {unit file}` first, and delete a file that git tracks with `git rm {unit file}`. Delete any other file with `rm {unit file}`. Without that setting every unit file is a plain file, and `rm {unit file}` deletes it. Claude Code asks the user unless the project already allows the command.

Write each unit to `{folder}/T-{unit number}.md` with Write, from the template in the Unit file section of `units.md`. Set `status: pending` and leave out `fixes`. Number the units from one more than the highest unit number left in `{folder}`, or from `T-001`.

Then write `{folder}/handoff.md` by the Hand-off file section of `units.md`. Take the matching case below.

| Case | Action |
|------|--------|
| No `handoff.md` exists | Write it with Write. Set `source_kind`, `source`, `prd` and `repository`, and leave `branch` and `base` empty for `nq-work`. The body holds `# Ask 1` with the ask and, under it, each clarification from Step 4. With a PRD, add `# Requirements` with each functional requirement in full. |
| `handoff.md` exists | Edit it. Set `source_kind`, `source`, `prd` and `repository`. Keep `branch`, `base` and every `# Ask` section. Append the ask as `# Ask {N}`, where `{N}` is one more than the highest Ask number. With a PRD, replace `# Requirements` with each functional requirement in full. |

Write a set `prd` in double quotes, such as `prd: "017"`. Without the quotes, YAML reads `017` as a number and drops the leading zeros.

In a run across repositories, write one plan folder per repository that has a unit, in the order of Step 5. The `plans/` folder of each lies where the Plan folder section of `units.md` sets it for that repository. Take the plan number by the rule of Step 3, and count the folders that this run has already written, so that two folders under one `plans/` folder get different numbers. The slug starts with the slug of the source. That is the PRD folder's slug, the slug of the folder that holds the `plan.md`, or a slug made from a title of a few words for an ask. The last part of the repository's path follows it after a hyphen, as in `plans/P-013-rate-limit-api/` and `plans/P-014-rate-limit-web/`. Write the unit files of the repository into its folder as above, numbered from `T-001`. Then write the folder's `handoff.md` with Write, with `branch` and `base` left empty and with the values below.

| Key or section | Value |
|----------------|-------|
| `source_kind`, `source` and `prd` | `ask`, `ask` and empty, whatever the source is. `nq-work` validates a repository's change against the `# Ask` sections, and the whole source asks for more than one repository builds. |
| `repository` | The full path of the folder's repository. |
| `# Ask 1` | The path of the source, when it is a PRD or a feature plan. Then the part of the source that this repository builds, word for word where the source states it. With a PRD, that part holds each functional requirement that the folder's units serve, in full, followed by each ruling on PRD open questions recorded in Step 4 that applies to this repository. Then each part of the contract that this repository provides or uses, quoted from `# Contract`. |
| `# Contract` | The contract of Step 5 in full. Every plan folder of the run holds the same text. |

Done when every replaced unit file is deleted, every new unit file is written with `status: pending`, and `handoff.md` holds the keys and sections above. In a run across repositories, that holds for the plan folder of each repository.

### Step 8: Print the units and hand off

Print one table with a row for each unit file written in Step 7. The Files column lists each path of the unit's Scope table.

```
| Unit | Title | Depends on | Files |
|------|-------|------------|-------|
| T-{unit number} | {unit title} | {depends-on, or none} | {paths} |
```

With `--plan-only`, print `/nq-work --plan {folder}` and then `Verdict: PASS`. In a run with a target repository, the printed command ends with `--repo {repo}`. Otherwise invoke `ngentiq:nq-work` with the Skill tool and `--plan {folder}`. The run ends when that call returns.

In a run across repositories, print one such table per plan folder, under a line that names the folder and its repository. With `--plan-only`, print one line `/nq-work --plan {folder} --repo {repository}` per plan folder, in the order of Step 5, and then `Verdict: PASS`. Otherwise invoke `ngentiq:nq-work` with the Skill tool once per plan folder, in that order, with `--plan {folder} --repo {repository}`. Wait for each call to return before the next. Each call is a whole `nq-work` run on its own work branch, with its own worktrees and its own checkpoint question. Read the `Verdict:` line of each run. After a run that does not end with `Verdict: PASS`, start no further run. Then print the table below with one row per plan folder, and print the verdict line last.

```
| Repository | Plan folder | Work branch | Verdict |
|------------|-------------|-------------|---------|
| {repository} | {folder} | {work branch, or none} | {the verdict line of its nq-work run, or not run} |
```

`{work branch}` is `branch` in the `handoff.md` of the plan folder, read after the runs. Each repository has its own work branch, so each gets its own pull request. `ngentiq:nq-generate-pr` with `--repo {repository}` writes the text of one.

Done when the table is printed and the run has either printed `Verdict: PASS` or invoked `nq-work`. In a run across repositories without `--plan-only`, done when each unit table, the table of repositories and the verdict line are printed.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | With `--plan-only`, the plan folder is written and the `nq-work` command is printed. In a run across repositories without `--plan-only`, every `nq-work` run ended with `Verdict: PASS`. |
| `FAIL` | The run stopped before writing. The reason goes in parentheses: `PRD review` or `requirements not covered`. In a run across repositories, `FAIL` also means that an `nq-work` run did not end with `Verdict: PASS`. The parentheses then name each repository that did not pass, as the user gave it after `--repo`, with `not run` after one whose run did not start, such as `FAIL (services/api, apps/web not run)`. |
| `ERROR` | The run stopped. The reason goes in parentheses: `no source`, `no git repository`, `PRD not found`, `several PRDs match`, `plan not found`, `several plan folders`, `stopped at existing units` or `question unanswered`. A failed prerequisite prints this line after its `ERROR:` text. |

A run with one repository that invokes `nq-work` prints no verdict line of its own. `nq-work` ends the run with its own verdict line. A run across repositories invokes `nq-work` once per plan folder. It prints the table of Step 8 and then its own verdict line.

## Constraints

- **Plan only.** Write only unit files and `handoff.md` in `{folder}`, or in each plan folder of a run across repositories. Change no source file, test or configuration, and run no unit.
- **Contract first.** In a run across repositories, write no unit file before the contract of Step 5 is settled.
- **No commit.** Commit nothing. With `plans.commit` set to `true`, `nq-work` commits the plan folder. Without that setting no skill commits it.
- **Done units stay.** Never change or delete a `done` unit file.
- **One command per shell call.** Claude follows the paragraph that replaces `{shell rule}` in the Agent brief section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md`. Read it there. When `shell.one_command_rule` in `.ngentiq/config.yml` is `false`, this rule is off, and Claude does not apply that paragraph.
