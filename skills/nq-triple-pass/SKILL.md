---
name: nq-triple-pass
description: Run N identical agents on one task in parallel and aggregate their independent results into one file.
when_to_use: Load it for a triple pass, a multi-pass or a one-shot assessment with independent readings, and use nq-research for a question with distinct parts.
argument-hint: "[pass-count] <task description>"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-triple-pass

This skill gives N general-purpose agents the same prompt on one task and has one more agent merge their results into `aggregated-result.md`. The passes are independent attempts at the same unchanged material, so the skill never splits the task into parts. It suits a one-shot assessment or a review of outside code, because nothing is fixed between passes.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `pass-count` | The number of passes, an integer from 2 to 7. The default is 3. Each pass adds about the token cost of the first. Use four or more only for a high-stakes decision. |
| `task description` | The task every pass works on. It is required. |

## Prerequisites

1. `$ARGUMENTS` holds a task description after the pass count is taken off. Otherwise stop and print:

```
ERROR: No task description specified.

Usage: /nq-triple-pass [pass-count] <task description>

Examples:
  /nq-triple-pass review the session start code
  /nq-triple-pass 5 analyze the authentication flow
  /nq-triple-pass assess tech debt in the payment module
```

2. The first token of `$ARGUMENTS`, when it is an integer, is from 2 to 7. Otherwise stop and print:

```
ERROR: Pass count {N} is outside the range 2 to 7.

Usage: /nq-triple-pass [pass-count] <task description>

Examples:
  /nq-triple-pass 2 review the session start code
  /nq-triple-pass 7 analyze the authentication flow
```

## Steps

### Step 1: Parse the arguments

Set the pass count from the first token of `$ARGUMENTS`, and take the rest as the task description.

- An integer from 2 to 7 is the pass count. Remove it from the task description.
- Any other integer fails Prerequisite 2, and 0 and negative numbers count among them. Stop and print the `ERROR:` block of Prerequisite 2.
- Any other token leaves the pass count at 3 and stays in the task description.
- A task description that is empty after this parse fails Prerequisite 1. Stop and print the `ERROR:` block of Prerequisite 1.

Done when the pass count and the task description are set, or an `ERROR:` block is printed.

### Step 2: Create the output folder

All output goes to `tmp/research/` at the project root. That folder is scratch space. The user copies a finding worth keeping into `docs/` by hand. Build a slug from the task description in lowercase, with each run of characters that are not letters or digits replaced by one hyphen. Trim hyphens from both ends, and cut the slug to at most 50 characters at the end of the last whole word. `{YYYYMMDD}` is today's date. When the folder `tmp/research/{YYYYMMDD}-{slug}/` exists, add the first free suffix of `-2`, `-3` and so on to `{slug}`. Create the folder `tmp/research/{YYYYMMDD}-{slug}/` with `mkdir -p`. An example is `tmp/research/20261129-auth-flow-review/`.

Done when the folder exists.

### Step 3: Launch the passes

Spawn one general-purpose agent per pass, each through its own `Agent` call with a `name`. Each pass's kind of work is execution. Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/models.md` and pass the model and the effort that it gives for that kind. Spawn at most five agents at once. Start each queued pass as soon as a running pass ends. Use the same agent type for every pass, because a mix of types splits the work by viewpoint. Before any pass starts, narrow any task too wide for one agent to finish without spawning more agents.

Name each pass for its pass file and never for its order. The names are `pass-a`, `pass-b`, `pass-c` and so on, matching the `pass-{letter}.md` file each one writes. The letter names the agent's pass file and nothing else. Never tell an agent the number of passes, or any order or rank among them. Every agent gets the prompt below, and only the path on the `Results file:` line differs. The pass file starts with the frontmatter in `${CLAUDE_SKILL_DIR}/pass-frontmatter-template.md`. An agent cannot resolve that variable, so the prompt names the file by its installed path.

```
Work on the task below thoroughly and on your own. Report every finding,
because full coverage matters more than brevity. Change no file except your
results file.

Task: {task description}
Results file: tmp/research/{YYYYMMDD}-{slug}/pass-{letter}.md

Write your complete findings in markdown to the results file. Before you write,
read ${CLAUDE_PLUGIN_ROOT}/skills/nq-triple-pass/pass-frontmatter-template.md in full. Begin
the results file with the frontmatter from that template. Fill its placeholders
with the task description and the date from your results file path, written as
YYYY-MM-DD.

Treat every assumption in this prompt, a plan or earlier notes as a hypothesis.
Check each one against the actual system. List the checked assumptions and the
unchecked ones. End with a report of at most 200 tokens. Start it with COMPLETE,
FAILED or BLOCKED. Give your results file path and the one or two findings with
the most effect on the next step.
```

Done when every pass has reported or ended.

### Step 4: Aggregate the results

A pass that reports FAILED or BLOCKED, or ends without a report, is not run again. With no completed pass, spawn no aggregator, record the aggregator as `not run` and go to Step 5. Otherwise aggregate the passes that completed. Name each missing pass and its state in the aggregator's prompt, in `aggregated-result.md` and in the Step 5 summary. Spawn one general-purpose agent with the name `aggregator`. The aggregator's kind of work is execution too, with the model and the effort of Step 3. It reads the completed pass files and writes `aggregated-result.md` in the layout of `${CLAUDE_SKILL_DIR}/aggregate-template.md`. The aggregation runs in an agent so that the pass files stay out of the main conversation.

```
You are aggregating {completed} pass files. Each pass file holds one agent's
findings on the same task. Read every pass file and write one consolidated
result to the results file. Change no file except your results file.
Read ${CLAUDE_PLUGIN_ROOT}/skills/nq-triple-pass/aggregate-template.md in full
before you write. Follow its frontmatter and its five sections. Put the task
description and the date from your results file path, written as YYYY-MM-DD, in
the frontmatter. End with one line that says COMPLETE or FAILED and gives your
results file path.

Pass files:
{the path of each pass file that completed}
Missing passes, to name in the Combined metrics section:
{each pass that failed or did not report, with its state, or "none"}
Results file: tmp/research/{YYYYMMDD}-{slug}/aggregated-result.md
```

An aggregator that ends without the COMPLETE or FAILED line counts as FAILED.

Done when `aggregated-result.md` exists, or the aggregator's failure or its `not run` state is recorded for Step 5.

### Step 5: Report the results

Print this summary. Write `none` on the aggregated result line when `aggregated-result.md` does not exist.

```
Triple pass complete
- Output folder: tmp/research/{YYYYMMDD}-{slug}/
- Pass files: pass-a.md to pass-{last letter}.md
- Aggregated result: aggregated-result.md
| Metric | Value |
|--------|-------|
| Passes completed | {completed} of {pass count} |
| Missing passes | {each pass name with its state, or "none"} |
| Aggregator | {completed, or its state} |
```

Done when the summary is printed.

## Constraints

- **Identical prompts.** Every pass gets the same prompt, and only the pass file path differs. Never split the task into parts, feed one pass into the next or have passes review each other.
- **Named agents.** Spawn every pass and the aggregator with a `name`.
- **Agents do the work.** The passes and the aggregation run in agents, never in the main conversation.
- **Plain output.** No line in a file from the skill or its agents names the tool that wrote the file.
