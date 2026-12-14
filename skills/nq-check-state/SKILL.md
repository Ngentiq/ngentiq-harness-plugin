---
name: nq-check-state
description: Read the present state of each pull request, issue, branch, file and step that a reply is about to name as done, open or waiting, and print the readings in one table before the answer.
when_to_use: Load it before any reply that tells the person what is done, what is left, what is next, what blocks or what waits on them, and before naming a pull request, an issue, a branch, a file or a step of theirs as open, pending or done from earlier in the session, and use nq-status for the health of the plugin and the configuration.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-check-state

The person acts outside the session and does not always say so: they merge a pull request, push a branch, close an issue, edit a file or run a command. This skill takes each thing Claude is about to state from memory, reads its present state from its source, prints the readings in one table and has Claude answer from the readings alone. The skill changes no file and starts no work.

## Steps

### Step 1: List what the reply would state

List each item the reply would name as done, open, merged, pushed, installed, missing, waiting or left. Take the items from the conversation, from a summary of it, from a list of tasks and from any file that records what is left, such as a resume file or a run report. A step that Claude asked the person to take is always an item, whether or not the person said they took it.

For each item write three things: the item, what Claude believes about it, and who was to act on it. The one to act is `you` for the person, `Claude` for the session, or a name for anyone else.

A reply about nothing but the code in front of Claude, with no item of this kind, has an empty list. Print `State check: nothing to read` and answer.

Done when each item has a belief and one who was to act, or the list is empty.

### Step 2: Choose the reading of each item

Take the reading of each item from the first row that fits. `{folder}` is the repository's folder, written as a full path.

| Item | Reading |
|------|---------|
| A pull request is open, merged or closed | `gh api repos/{owner}/{repository}/pulls/{number} --jq "{state: .state, merged: .merged, head: .head.sha}"` |
| The checks of a pull request | `gh pr checks {number} --repo {owner}/{repository}` |
| An issue is open or closed | `gh api repos/{owner}/{repository}/issues/{number} --jq .state` |
| A branch exists on the remote, or is level with it | `git -C {folder} ls-remote --heads {remote} refs/heads/{branch}`, against `git -C {folder} rev-parse {branch}` |
| A commit is on a branch | `git -C {folder} merge-base --is-ancestor {commit} {branch}`, where exit 0 means it is |
| Which branch a checkout is on, and what is uncommitted | `git -C {folder} status -sb` |
| A file exists or holds some text | The Read tool on the file, or one `grep` on it |
| The version of an installed package or plugin | The Read tool on its manifest |
| A command the person was to run | The file, the branch or the record that the command changes, by one of the rows above |
| Anything else | One command or one file read that shows the state, which Claude names |

`git status` and `git branch -vv` compare with a stored copy of the remote, which can be stale. So a reading of the remote is `git ls-remote`. An item that no command and no file can show has the reading `none`.

Done when each item has a reading or `none`.

### Step 3: Read

Claude runs the readings itself, each as its own tool call, and sends the calls that do not depend on each other in one message. It starts no agent: each reading is one command or one file read, which costs less than an agent's start.

A reading that was denied, failed to start or could not reach the remote is `not read`. Claude does not fall back to what it believes.

Done when each item has an output or `not read`.

### Step 4: Compare and print

Give each item one status.

| Status | Meaning |
|--------|---------|
| `SAME` | The reading shows what Claude believed |
| `CHANGED` | The reading shows another state, such as a pull request that is merged |
| `NOT READ` | The reading is `none` or `not read` |

Read `${CLAUDE_SKILL_DIR}/layout.md` in full and print the result in its layout. Write the table's rows first. Then count the rows of each status for the first line, so the line agrees with the table.

Done when the result is printed in the layout, and the three numbers of its first line equal the counts of the rows.

### Step 5: Answer from the readings

Write the reply to the person's question from the table alone. A `CHANGED` item is stated as it reads now, and the reply drops every request that the reading shows is already met. A step that a `CHANGED` item frees for Claude goes under what is left for Claude. A `NOT READ` item is named as not read, with no state.

Done when the reply states no item that is absent from the table, and asks the person for nothing that a reading shows is done.

## Constraints

- **Read only.** Change no file, start no work and fix nothing. The work that a reading frees starts after the reply, by the person's word or by the task Claude already has.
- **Read, never recall.** Every state in the reply comes from a reading of this run. A fact from earlier in the session, from a summary or from a list is a lead for Step 1 and never a reading.
- **The person's steps count as unknown.** A step Claude asked the person to take is neither done nor open until a reading shows which.
- **No reading, no state.** When an item cannot be read, the reply says so and gives no state for it.
