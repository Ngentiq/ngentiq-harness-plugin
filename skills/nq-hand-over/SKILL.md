---
name: nq-hand-over
description: Write a hand-over file so that a fresh session continues this session's unfinished work.
when_to_use: Load it when the user asks to hand over, wrap up or continue the work in a new session, and when one piece of work ends with a part still open, and use nq-brief for work that starts new.
argument-hint: "[topic or what the next session is for]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-hand-over

A **hand-over file** tells a fresh session how to continue the work of this one. The next session has the file and nothing else from this conversation. Each message re-reads the whole conversation, so a long session costs more for each step, and the hand-over file lets the next piece of work start in a new session without that cost. The skill writes one file under `tmp/` and changes no other file.

**Arguments**: $ARGUMENTS

The arguments name the topic, or what the next session is for. With no argument, Claude takes the topic from the work of the session.

## Steps

### Step 1: Make the file's path

Run `date +%Y%m%d-%H%M` and take its output as `{stamp}`. `{topic}` is two to five lowercase words joined by hyphens, from the arguments or from the work of the session. The file `{file}` is `tmp/hand-over/{stamp}-{topic}.md` under the install root, the folder the session started in, written as a full path. A session in a git worktree has its own copy of the repository, so the full path keeps the file in the install root. Create the folder `tmp/hand-over/` with `mkdir -p`. When git does not ignore `tmp/`, tell the user that the file is not ignored, and commit nothing.

Done when the folder exists and `{file}` is a full path.

### Step 2: Read the state

List every worktree, branch, stash, pull request and issue that this session made or changed, and each one the next session acts on. Load `nq-check-state` for the list. Each row of the state table in the file comes from a reading of this turn and names the command that read it.

Done when each listed item has a reading, or is marked `not read`.

### Step 3: Write the file

Read `${CLAUDE_SKILL_DIR}/layout.md` in full. Write `{file}` in its layout, by the rules for writing it there. The file follows the project's rules for a new file, such as a copyright notice that the project's instruction file requires.

Done when `{file}` exists, holds every part of the layout, and its state table holds every item of Step 2.

### Step 4: Tell the user

Print the full path of `{file}`. When Claude starts the next session itself, Claude writes its brief with `nq-brief`. That brief's "Current behavior" part points at `{file}` and copies nothing from it.

Done when the full path is printed, and the brief of a next session that Claude starts points at `{file}`.

## Constraints

- **Point, do not copy.** What a plan, a decision document, an issue, a commit or a diff already holds stays there, and the file gives its path or its URL.
- **No secret.** The file holds no secret, token, password or personal detail.
- **One file.** The skill writes `{file}` and no other file.
