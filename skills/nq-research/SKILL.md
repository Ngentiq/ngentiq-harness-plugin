---
name: nq-research
description: Research a question by splitting it into distinct parts and writing a cited summary.
when_to_use: Load it for a question with several distinct angles in the codebase, the web or both, and use nq-triple-pass for several identical passes on one task.
argument-hint: "<research question>"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-research

This skill takes a research question and returns one cited summary in a dated folder. It answers a small question itself and splits a broad one into distinct parts, each with its own agent, prompt and part file. It never gives two agents the same prompt and never writes part content itself.

**Arguments**: $ARGUMENTS

## Prerequisites

1. A research question is given as the argument. Otherwise stop and print:

```
ERROR: No research question given.

Usage: /nq-research <research question>

Examples:
  /nq-research how should this service cache its database reads
  /nq-research compare test runners for a TypeScript monorepo
```

## Steps

### Step 1: Clarify the question

Check that the question settles four points. Scope is what is in and out of bounds. Audience is the reader of the result and the decision it informs. Sources are the codebase, the web or both. Depth is a quick scan or a thorough investigation across many sources.

When the question leaves a point open, ask the user with `AskUserQuestion`. Ask one question at a time, and ask only about the four points. Ask nothing that a part agent can find in the codebase or on the web. Decide each point that the user leaves unanswered yourself. Record each such decision as an assumption. Skip the questions when the question already names its scope, audience, sources and depth.

Done when each of the four points is answered by the question or the user, or is recorded as an assumption.

### Step 2: Create the output folder

Write a slug from a short summary of the clarified question. Lowercase it. Replace each space and each other character besides a letter or digit with a hyphen. Collapse repeated hyphens, and trim hyphens from both ends. Cut the slug to at most 50 characters at the last whole word.

Create the folder `tmp/research/{YYYYMMDD}-{slug}/` in the project, where `{YYYYMMDD}` is today's date, such as `20261129`. When that folder exists, add the first free suffix of `-2`, `-3` and so on to `{slug}`. The folder is scratch space. The user copies a finding worth keeping out of it by hand.

Done when the folder exists.

### Step 3: Split the question into parts

Answer a question that takes only a handful of tool calls yourself. On that inline route, write the cited answer and the assumptions from Step 1 to `SUMMARY.md` in the folder. Then skip Steps 4 and 5 and go to Step 6.

Otherwise split the question into distinct parts, usually 2 to 6. Each part covers a different angle, component or dimension, and no part restates the whole question. Useful axes are current state and options, technical cost and operational cost, distinct subsystems, and distinct candidate solutions.

Give each part a slug from its title, by the slug rules of Step 2. Read `${CLAUDE_SKILL_DIR}/plan-template.md` in full. Write `plan.md` to the folder in that file's shape, with the assumptions from Step 1.

Done when `plan.md` lists every part with its slug and the assumptions, or the inline `SUMMARY.md` is written.

### Step 4: Spawn one agent per part

Read `${CLAUDE_SKILL_DIR}/prompts.md` in full. Fill `{part template}` in the part prompt with `${CLAUDE_SKILL_DIR}/part-template.md`, the full path of the part template. Spawn one agent per part with the `Agent` tool, in parallel. Each part agent's kind of work is judgment. Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/models.md` and start the agent the way that file sets out for that kind. Run at most five agents at once. Start each queued part when a running agent ends.

Give each agent the part prompt from `prompts.md`, filled in for its own part. `{scope}`, `{sources}`, `{depth}` and `{assumptions}` are the points that Step 1 settled, with `none` for no assumption. `{N}` is the number of parts. Each agent writes its findings to `part-{NN}-{part-slug}.md` in the folder. `{NN}` has two digits, as in `part-01-current-state.md`.

On the first NEED-INPUT report of a part, put the part's question to the user with `AskUserQuestion`. Wait for the answer. Send the answer with `SendMessage` to the agent that asked, as its one reply. A declined question makes the part a missing part. Do not answer or re-run a part that ends with FAILED, BLOCKED, a second NEED-INPUT or no report. Hand each such part and its state to Step 5 as a missing part.

Done when every part agent has reported or ended.

### Step 5: Write the summary

Spawn one synthesis agent with the synthesis prompt from `${CLAUDE_SKILL_DIR}/prompts.md`. The synthesis agent's kind of work is judgment too, and Claude starts it the way Step 4 sets out. Fill it with the part files of the parts that completed and with each missing part and its state. `{completed count}` is the number of parts that completed. The synthesis agent writes `SUMMARY.md` to the folder.

Done when `SUMMARY.md` exists, or the synthesis agent's failure is noted for Step 6.

### Step 6: Report the results

Print this report. On the inline route, print only the output folder line and the summary line. When the synthesis agent failed, print its failure in place of the summary line.

```
## Research complete

### Output
- Output folder: tmp/research/{YYYYMMDD}-{slug}/
- Plan: plan.md
- Part files: part-01-{part-slug}.md to part-{NN}-{part-slug}.md
- Summary: SUMMARY.md

### Parts
| # | Part | Part file | State |
|---|------|-----------|-------|
| 01 | {part title} | part-01-{part-slug}.md | {COMPLETE, FAILED, BLOCKED, NEED-INPUT or no report} |
```

Done when the report is printed.

## Constraints

- **Distinct prompts.** Each part agent gets its own prompt, scoped to its own part. Never give two agents the same prompt.
- **Agents write the parts.** Each part agent writes its own part file, and the skill writes no part content itself.
- **Parts run independently.** No part feeds another part, and the synthesis runs once, at the end.
- **Output stays in the folder.** Every file the skill and its agents write goes to `tmp/research/{YYYYMMDD}-{slug}/` in the project.
- **No attribution.** No file in the output folder names the tool that wrote it.
