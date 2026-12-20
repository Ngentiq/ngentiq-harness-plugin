---
name: nq-agent-writing
description: Write or edit a document that an agent reads, so that the agent follows the same process on every run.
when_to_use: Load it before you create or edit a skill, a CLAUDE.md or AGENTS.md, a file that an instruction file points at, or a brief, and use nq-write-plain for the prose style of any text.
argument-hint: "[document path]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-agent-writing

This skill applies the rules for a document that an agent reads: a skill, a `CLAUDE.md` or `AGENTS.md`, a file that an instruction file points at, and a brief. The rules cover what goes where and how a step ends. The prose rules are in `nq-write-plain`.

**Arguments**: $ARGUMENTS

The argument names the document to write or edit. With no argument, the document is the one that Claude is about to write or edit in the conversation.

## Steps

### Step 1: Name the document and its kind

Take the document from the arguments, or from the conversation. Its kind is one of skill, instruction file, a file that an instruction file points at, or brief. A brief goes to `nq-brief`, which holds the layout of a brief. A custom skill of the project that does not exist yet goes to `nq-create-skill`, and this skill's rules then apply to its text. When the conversation names no document, ask the user which document to write or edit.

Done when the document's path and its kind are known, or the work has gone to `nq-brief` or `nq-create-skill`.

### Step 2: Read the rules

Read `${CLAUDE_SKILL_DIR}/rules.md` and `${CLAUDE_PLUGIN_ROOT}/skills/nq-write-plain/rules.md` in full. Read the document too, when it exists.

Done when both rule files are read, and the document is read or known to be new.

### Step 3: Place each piece of content

Sort each piece of the document into a step, reference that every case needs, or reference that only some cases need. Keep the first two in the file. Move the third behind a pointer, and word the pointer by the rules under "Pointers" in `rules.md`.

Done when every piece has one place, and each piece behind a pointer has a pointer that names its case.

### Step 4: Write and check

Write the document. Test it against each section of `rules.md`, and fix each place that fails. Then apply the prose rules of `nq-write-plain` to the new text.

Done when every step of the document ends on a completion criterion, each key term keeps one name, no meaning stands in two places, and every rule of `rules.md` is applied.

## Constraints

- **One place for each meaning.** A rule that another file holds gets a pointer to that file, not a copy.
- **State the target, not the ban.** The document names the behaviour it wants, and keeps a ban for a hard limit with the target beside it.
