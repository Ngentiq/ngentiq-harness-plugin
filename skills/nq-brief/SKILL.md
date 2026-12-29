---
name: nq-brief
description: Write the brief that starts a thread, an agent or a delegate, or that an issue carries for an agent to pick up later.
when_to_use: Load it before you start a thread or an agent outside a skill of this plugin, before you write an issue for an agent, and when the user asks for a prompt, a brief or instructions for other work, and use nq-hand-over for a session that continues this session's unfinished work.
argument-hint: "[the ask]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-brief

A **brief** is the text that starts a thread or an agent. Its **reader** is a session with none of your context, which has the brief and nothing else and acts on every line. This skill writes one brief for one **ask**, with one place for the work and an ending that removes what the reader made. A second ask gets its own brief.

**Arguments**: $ARGUMENTS

With no argument, the ask is the work that the conversation names for the reader.

## Steps

### Step 1: Check that a brief is the right text

Take the first row that matches what Claude starts or writes.

| What Claude starts or writes | What to do |
|---|---|
| A thread or a session in any client | Write a brief |
| An agent or a delegate that Claude starts itself | Write a brief |
| An issue that an agent picks up later | Write a brief, with the rows for a reader that starts later |
| A session that continues this session's unfinished work | Write the hand-over file with `nq-hand-over` first. The brief then points at that file |
| A message to a session that works for another project | Follow the project's instruction file for messages between projects, and write no brief |
| An agent that a skill of this plugin starts | Write no brief. That skill holds its own |

When the ask is unclear, ask the user what the reader is to do before Step 2.

Done when a row is chosen, and Claude has stopped for a row that writes no brief.

### Step 2: Read what the brief will name

1. Load `nq-check-state` for each branch, pull request, issue and file that the brief will name. A fact remembered from earlier in the session is a lead and not a reading.
2. Read the project's instruction file, `CLAUDE.md`, or `AGENTS.md` when `CLAUDE.md` does not exist. Note each rule in it that binds a file the reader writes or a command the reader runs, such as a notice that every file carries.
3. Find the project's decision or standards documents for the area of the ask, such as the files the instruction file names, `standards/` or `adrs/` at the project root. The brief names each one by full path. A project with none gets `None` in rule 2 of the rules block.
4. Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/models.md` and the `model_selection` section of `.ngentiq/config.yml`. Take the reader's kind of work from the table: Execution for a reader that writes or changes code or runs commands, Authoring for one that writes documentation, Scout for a read-only sweep of many files, and Judgment for a plan or a choice that no check settles. Note the agent type, the model and the effort of that kind.
5. Decide whether the reader changes files.

Done when each named item has a reading, the instruction file's binding rules and the decision documents are listed or marked `None`, the reader's model is known, and the brief's reader is known to change files or only read.

### Step 3: Choose the one place for the work

The brief names one place for the work. The reader never chooses its own.

| The work | The place |
|---|---|
| Changes files in a repository | The reader's own worktree, on a branch that the brief names, from a base that the brief names |
| Reads only: a review, a check, research with no file to commit | A detached worktree, made with `git worktree add --detach`. It makes no branch, so none is left behind |
| A thread that the client gives its own worktree, as T3 Code can | That worktree. The brief names the branch and tells the thread to make no other worktree |

A worktree that the reader makes itself goes under the worktree root, in `<root>/<repository>/<name>`. The root is `.claude/worktrees` under the install root, the folder the session started in. When `worktrees.path` in the install root's `.ngentiq/config.yml` names another folder, the root is that folder, and a relative path there is taken from the install root. A worktree goes nowhere else, such as `/tmp` or a session's scratchpad.

Done when the brief's place is one row of the table, with its full path, its branch and its base commit, or with `--detach` for a reader that only reads.

### Step 4: Write the brief

Read `${CLAUDE_SKILL_DIR}/layout.md` in full. Write the brief in its layout, with every part in its order, by the rules for each part there. Put the four criteria of "How the work ends" in it word for word, after the brief's own criteria. Put the rules block under "Rules", with each place in angle brackets filled in from Step 2 and Step 3.

Done when the brief holds every part of the layout, and a part with nothing to say holds the word `None`.

### Step 5: Check the brief

Test the brief against each line below, and fix each line that fails.

- [ ] The first line is the ask.
- [ ] Every fact has its source, and every conclusion is marked as Claude's.
- [ ] Each criterion is settled by one check.
- [ ] The four criteria of "How the work ends" are there, word for word.
- [ ] One place for the work is named, and a reader that only reads makes no branch.
- [ ] The rules block is there, with the decision documents named or `None`.
- [ ] The final report says where it goes.
- [ ] The brief holds no secret.
- [ ] The model is named where Claude starts the reader.

Done when every line holds.

### Step 6: Start the reader, or hand the brief over

Claude starts the reader with the brief and names its model from Step 2, or prints the brief for the user when the user starts the reader or files the issue. When the reader sends its report back to this session, Claude ends its turn and waits for the report, with no timer.

When the report arrives, Claude loads `nq-check-state` for each item the report names before it repeats the item. A thread or a session whose report shows success is settled by the client's own means. When the report names a worktree or a branch that git refused to remove, Claude tells the user which one and why.

Done when the reader is started with its model named, or the brief is printed for the user, and each item of a report that arrived has a reading.

## Constraints

- **One ask per brief.** A second ask gets its own brief.
- **No secret.** The brief holds no secret, token or password.
- **Say what, not how.** The brief describes what is true when the work is finished, and the reader chooses the way.
