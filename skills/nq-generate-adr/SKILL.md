---
name: nq-generate-adr
description: Write one numbered Architecture Decision Record to adrs/ from a decision that the user describes.
disable-model-invocation: true
argument-hint: "<decision> [--supersedes <number>]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-generate-adr

This skill takes a decision that the user describes and writes one Architecture Decision Record (record) to `adrs/ADR-{NNN}-{slug}.md` in the project. The skill never overwrites a record. It marks an earlier record as superseded only when the user names that record.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `<decision>` | The decision to record, in the user's words. Required |
| `--supersedes <number>` | The number of an earlier record that the new record replaces. The skill marks that record as superseded. No earlier record changes without this flag |

## Prerequisites

1. A decision is given as the argument. Otherwise stop and print:

```
ERROR: No decision given.

Usage: /nq-generate-adr <decision> [--supersedes <number>]

Examples:
  /nq-generate-adr keep user sessions in the database
  /nq-generate-adr send notifications through a message queue --supersedes 4
```

2. When `--supersedes` is given, the value after it is a whole number from 1 to 999. Otherwise stop and print:

```
ERROR: --supersedes needs the number of an earlier record, such as 4 or 004.

Usage: /nq-generate-adr <decision> [--supersedes <number>]

Examples:
  /nq-generate-adr send notifications through a message queue --supersedes 4
  /nq-generate-adr move sessions to the database --supersedes 012
```

## Steps

### Step 1: Find the record to supersede

Skip this step when the argument has no `--supersedes` flag. Otherwise pad the flag's value with zeros to three digits. That padded value is `{MMM}`.

Run `ls adrs` to list the records. Find each listed file whose name starts with `ADR-{MMM}-` and ends in `.md`. When `adrs/` is missing or holds no such file, stop and print:

```
ERROR: No record ADR-{MMM} exists in adrs/.

Usage: /nq-generate-adr <decision> [--supersedes <number>]

Examples:
  /nq-generate-adr send notifications through a message queue --supersedes 4
```

When more than one file matches, ask the user with `AskUserQuestion` to choose the file to supersede. When the user gives no answer, stop and print `ERROR: No record was chosen among the files numbered ADR-{MMM}.` The one matching file, or the file that the user chose, is `{earlier record}`.

Read `adrs/{earlier record}` in full. When its status already says `Superseded`, stop and print `ERROR: ADR-{MMM} is already superseded.`

Done when the step is skipped or ends the run, or when `adrs/{earlier record}` is read.

### Step 2: Clarify the decision

Read the decision. Check that it names a choice of the project, such as a technology, a structure, a boundary or a rule. A decision with no such choice is too vague to record. When the decision names no such choice, ask the user for the choice with `AskUserQuestion`. When the user gives no answer, stop and print `ERROR: The decision names no choice to record.`

Then check the decision for open points that change the record, such as the scope of the choice or the alternatives to compare. Ask the user about each open point with `AskUserQuestion`, one question at a time. Ask nothing that the code can answer. Leave a point that the user does not answer out of the record.

Done when the decision names a choice, with every open point answered or left out, or when the run has stopped.

### Step 3: Read the project context

Read `CLAUDE.md`, `README.md` and `CONTRIBUTING.md` at the project root when they exist. Read each architecture document that one of those files names. These documents give the layer boundaries, module structure and dependency direction that the decision affects. A missing file leaves its part of the context empty and stops nothing.

Run `ls adrs` to list the earlier records. Read each record whose title touches the decision. Note each earlier record that the decision conflicts with, for the Context section. A missing `adrs/` folder leaves the list empty.

Done when each of these files that exists is read, and each conflicting record is noted or none is found.

### Step 4: Analyze the decision

Find the problem that the decision solves, the alternatives with their costs, the effect on the current code and the consequences of the decision. Read the code that the decision touches. Do the reading yourself when it fits in a handful of tool calls. Otherwise spawn `Explore` agents with the `Agent` tool, in parallel, at most four and one per area of code that the decision touches. Each agent's kind of work is scout. Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/models.md` and pass the model and the effort that it gives for that kind. Give each agent this prompt. `{decision}` is the decision with the answers from Step 2, and `{area}` is the agent's area of code.

```
Read the code of one area for an architecture decision. Read files and
change nothing.

Decision: {decision}
Area: {area}

Report each file of the area by path with its role. Report how the
decision changes each file.

End with one line that says COMPLETE, FAILED, BLOCKED or NEED-INPUT.
```

A last line other than COMPLETE counts as a failed agent, and so does a missing last line. Read the area of each failed agent yourself.

A decision about code that does not exist yet needs no agent. Analyze it from the decision, the answers from Step 2 and the documents from Step 3.

Done when the problem, the alternatives, the effect on the code and the consequences are each known.

### Step 5: Test whether the decision needs a record

A decision needs a record when it passes every test below.

| Test | The decision passes when |
|------|--------------------------|
| Hard to reverse | Undoing the decision later costs real work |
| Surprising without a record | A later reader of the code would miss the reason for the choice |
| A real choice | The project chose between alternatives that each cost something |

When the decision fails a test, tell the user the failed test and the reason. Ask the user with `AskUserQuestion` whether to write the record anyway or stop. When the user chooses to stop or gives no answer, print `Record not written: {failed test}` and end the run.

Done when the decision has passed every test or has the user's leave to be written anyway, or when the run has ended.

### Step 6: Choose the number and the file name

Run `ls adrs` to list the records. Find the highest number among the file names of the form `ADR-`, then three digits, then a hyphen, ending in `.md`. The record number `{NNN}` is that number plus one, padded with zeros to three digits. When `adrs/` is missing or holds no such file, `{NNN}` is `001`. When the highest number is `999`, stop and print `ERROR: The three-digit record range of adrs/ is full at ADR-999.`

Write a decision title `{decision title}` of a few words from the decision. Make the slug `{slug}` from `{decision title}`. Lowercase the title. Replace each character other than a letter or digit with a hyphen. Collapse repeated hyphens, and trim hyphens from both ends. Cut the slug to at most 40 characters at the last whole word. When the result is empty, the slug is `decision`.

Done when `{NNN}`, `{decision title}` and `{slug}` are known, or when the run has stopped.

### Step 7: Write the record

Run `ls adrs` again just before the write. When a listed file starts with `ADR-{NNN}-`, stop and print `ERROR: A record numbered ADR-{NNN} appeared in adrs/ during the run. Nothing was written.`

Read `${CLAUDE_SKILL_DIR}/adr-template.md` in full. Write the record to `adrs/ADR-{NNN}-{slug}.md` in the layout of `adr-template.md`. The Write tool creates `adrs/` when the folder is missing. Fill the record with the findings from Step 4. Name each conflicting record from Step 3 by path in the Context section. After a failed test in Step 5 and the user's choice to write anyway, end the Context section with one line naming the test. Write each secret value as the name of the variable or file that holds the value.

Done when `adrs/ADR-{NNN}-{slug}.md` exists in the layout of `adr-template.md`, or when the run has stopped.

### Step 8: Mark the earlier record superseded

Skip this step when Step 1 found no `{earlier record}`.

Edit `adrs/{earlier record}` with the Edit tool. Change its frontmatter `status` value to `Superseded by ADR-{NNN}`. Replace the text under its `Status` heading with `Superseded by ADR-{NNN}.` Change nothing else in the earlier record. When the earlier record has neither a frontmatter `status` line nor a `Status` heading, leave the earlier record unchanged and keep that fact for Step 9.

Done when the step is skipped, or when `adrs/{earlier record}` names `ADR-{NNN}` as its successor or stays unchanged for want of a status.

### Step 9: Print the result

Print this block. Print the supersedes line only when Step 8 marked the earlier record. Print the not-marked line only when Step 8 left the earlier record unchanged. Leave both lines out when the run has no `--supersedes` flag.

```
## Record written

- Record: adrs/ADR-{NNN}-{slug}.md
- Status: Proposed
- Supersedes: adrs/{earlier record}
- Not marked as superseded: adrs/{earlier record} has no status to change
- Alternatives considered: {count}
```

Done when the block is printed.

## Constraints

- **Records only.** Change no source file, test or configuration. The skill writes `adrs/ADR-{NNN}-{slug}.md` and changes only the status of `adrs/{earlier record}`.
- **No overwrite.** Every run writes a new numbered file, and no run writes over an existing record.
- **Supersede only on request.** Change an earlier record only when the user names it with `--supersedes`.
- **Facts from the code.** The Context section states what the code and documents hold at the time of the run. The consequences state trade-offs that follow from the decision.
- **Stop after the record.** End the run after Step 9. Start no build, and offer none.
- **No attribution.** The record names no tool that wrote it.
