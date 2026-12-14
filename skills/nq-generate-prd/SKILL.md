---
name: nq-generate-prd
description: Write a filled product requirements document (PRD) from a feature description, grounded in the codebase, and add it to the PRD index.
when_to_use: Load it to write the PRD for a feature before planning starts, and use nq-review-prd to check an existing PRD.
argument-hint: "<feature description> [--repo <folder>]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-generate-prd

This skill turns a feature description into one filled product requirements document (PRD) at `docs/prd/{NNN}-{slug}/{slug}.md` and adds its row to `docs/prd/INDEX.md`. It asks the user about gaps in the description and reads the code for context. It never overwrites an existing PRD and changes no code.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `<feature description>` | The feature to write the PRD for, in the user's words. |
| `--repo <folder>` | The target repository of the run. With it, read the Target repository section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` and follow it in every step. The default is the install root, which is the folder the session started in. The skill takes `--repo <folder>` out of `$ARGUMENTS`, and the rest is the feature description. |

## Prerequisites

1. A feature description is given as the argument. Otherwise stop and print:

```
ERROR: No feature description given.

Usage: /nq-generate-prd <feature description> [--repo <folder>]

Examples:
  /nq-generate-prd add CSV export to the billing page
  /nq-generate-prd let administrators lock user accounts after failed logins
  /nq-generate-prd add CSV export to the billing page --repo services/billing
```

2. With `--repo <folder>`, the folder is a git repository, so `git -C <folder> rev-parse --show-toplevel` succeeds. The path that the command prints is `{repo}`. Otherwise stop and print `ERROR: The folder <folder> is not a git repository.`

## Steps

### Step 1: Clarify the description

Read the feature description. Check that it names a problem to solve or a behavior to build. A description with neither is too vague to write requirements from. When the description names neither, ask the user for the problem with `AskUserQuestion`. When the user gives no answer, stop and print `ERROR: The feature description names no problem or behavior to write requirements for.`

Then check that the description answers each point below. Infer an answer when the description supports it.

| Point | Question |
|-------|----------|
| Users | Who uses the feature, a person or a system? |
| Problem | What fails or is missing today? |
| Scope | Where does the feature live in the system, and where does it stop? |
| Motive | Why does the project need the feature at this time? |

Ask the user about each open point with `AskUserQuestion`, one question at a time. `${CLAUDE_SKILL_DIR}/clarifying-questions.md` holds example questions. Ask nothing that the code can answer. Step 3 reads the code. Skip the questions when the description answers every point. Record each point that the user leaves unanswered for a `NEEDS-INPUT` marker in the PRD.

Done when the description names a problem or a behavior, with every point answered or recorded for a marker, or when the run has stopped.

### Step 2: Read the project context

Read `CLAUDE.md`, `README.md` and `CONTRIBUTING.md` at the project root when they exist. Read each architecture, testing or standards document that one of those files names. Read `docs/prd/INDEX.md` when it exists. Then read each PRD in the index whose title touches the feature's domain. The PRD of a row sits in the folder of `docs/prd/` whose name starts with the row's number and a hyphen. Its file name is the rest of the folder name with `.md` added. Those PRDs hold scope boundaries and decisions that the new PRD respects. A missing file leaves its part of the context empty and stops nothing.

Done when each of these files that exists is read.

### Step 3: Explore the codebase

Find the code that the feature touches, by the areas below. Do the exploration yourself when it fits in a handful of tool calls. Otherwise spawn `Explore` agents with the `Agent` tool, in parallel, one per area that the feature touches. Each agent's kind of work is scout. Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/models.md` and pass the model and the effort that it gives for that kind.

| Area | What the agent looks for |
|------|--------------------------|
| Related features | Code in the feature's domain, with the patterns, interfaces and naming rules to follow |
| Architecture | Layer boundaries and dependency flow, where the feature fits and what depends on it |
| Standards and tests | Standards documents, configuration patterns, the test framework and the test folders |
| Data and integrations | Schemas, stored formats, and the services or APIs that the feature calls |

Give each agent this prompt. `{feature summary}` is the description with the answers from Step 1. `{area}` and `{what the agent looks for}` come from the agent's row of the table. Read the Repository paragraph section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` and fill `{repository paragraph}` by it.

```
Explore this repository for one area of a planned feature. Read files and
change nothing.

{repository paragraph}

Feature: {feature summary}
Area: {area}
Look for: {what the agent looks for}

Report each relevant file by path with its role. Report the patterns and
naming rules to follow, the extension points for the feature and any
conflict with it.

End with one line that says COMPLETE, FAILED, BLOCKED or NEED-INPUT.
```

An agent that ends without that line counts as FAILED. An agent that ends with any line other than COMPLETE has failed its area. An agent that reports no file has also failed its area. Explore each failed area yourself.

Confirm each path from the findings with a read or a file listing before the PRD names it. An agent's finding is not a confirmation. The PRD names an unconfirmed file only with an `ASSUMPTION` marker.

Done when every area that the feature touches has its files, patterns and extension points listed, with each path confirmed or marked.

### Step 4: Choose the number, title and slug

Find the PRD folders with a file search for `docs/prd/*/*`. The folders that hold a match are the PRD folders. A missing `docs/prd/` gives no match, which is no failure, so do not use `ls`, which fails on a missing folder and shows the person a failed command. Find the highest number among the folder names that start with three digits and a hyphen. The PRD number `{NNN}` is that number plus one, padded with zeros to three digits. When `docs/prd/` is missing or holds no such entry, `{NNN}` is `001`. When the highest number is `999`, stop and print `ERROR: docs/prd/ has no free three-digit PRD number.`

Write a PRD title `{PRD title}` of a few words that names the feature. Make the slug `{slug}` from `{PRD title}`. Lowercase the title. Replace each character other than a letter or digit with a hyphen. Collapse repeated hyphens, and trim hyphens from both ends. Cut the slug to at most 40 characters at the last whole word. When the result is empty, the slug is `feature`.

A listed entry that ends in `-{slug}` holds an earlier PRD with the same slug. Leave each earlier entry untouched, and keep its name for Step 8. The new PRD still takes `{NNN}`.

Done when `{NNN}`, `{PRD title}` and `{slug}` are set, with the name of each earlier entry kept, or when the run has stopped.

### Step 5: Write the PRD

List the files that match `docs/prd/{NNN}-*/*` just before the write. A match means that the target folder or another PRD folder with the number already exists. In that case stop and print `ERROR: docs/prd/{NNN}-{slug}/ or another PRD numbered {NNN} already exists. Run the skill again.`

Read `${CLAUDE_SKILL_DIR}/prd-template.md` and `${CLAUDE_SKILL_DIR}/section-guide.md` in full. Write the PRD to `docs/prd/{NNN}-{slug}/{slug}.md` in the layout of `prd-template.md`. Fill each section from Steps 1 to 3 by the rules in `section-guide.md`. The PRD holds content in every section, never a copied placeholder.

Mark content as the markers table in `section-guide.md` sets out. Put a `NEEDS-INPUT` marker in the section that each point recorded in Step 1 belongs to. Write each secret value as the name of the variable or file that holds it.

A failed write stops the run. Print `ERROR: docs/prd/{NNN}-{slug}/{slug}.md could not be written.`

Done when `docs/prd/{NNN}-{slug}/{slug}.md` exists with every section and subsection of `prd-template.md`, or when the run has stopped.

### Step 6: Review the PRD

Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-review-prd/checks.md` and `${CLAUDE_SKILL_DIR}/prd-checks.md` in full. Run the checks of the Sections, Document header, Markers, Placeholders and Pass rules headings of `checks.md` over the PRD, and every check in `prd-checks.md`. Run nothing under the Feasibility heading of `checks.md`. Fix each finding from the answers of Step 1 and the findings of Steps 2 and 3. Replace the content with a `NEEDS-INPUT` marker where no source can fix a finding. A section that holds only a `NEEDS-INPUT` marker beyond its heading has that marker's `NEEDS-INPUT` finding and fails no other check. Record each finding with its section, its fault and the action taken.

Run the checks again after the fixes. Repeat until a pass finds nothing other than `NEEDS-INPUT` markers.

Done when a pass of those checks finds nothing other than `NEEDS-INPUT` markers, and every finding of the earlier passes is recorded.

### Step 7: Add the row to the index

Read the Index section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-prd-status/index-layout.md` and `${CLAUDE_SKILL_DIR}/index-template.md` in full. Then read `docs/prd/INDEX.md` and take the matching case below.

| Case | Action |
|------|--------|
| The index is missing | Write `docs/prd/INDEX.md` in the layout of `index-layout.md`, with the new row. |
| The index has no `## All PRDs` heading | Append the heading and the table header from `index-layout.md` with Edit, then the new row. |
| The index has the `## All PRDs` table | Add the new row after the last row of the table with Edit. |

Write the new row in the form of `index-template.md`. Change no existing row. A failed write or edit stops the run. Print `ERROR: docs/prd/INDEX.md could not be updated. The PRD is at docs/prd/{NNN}-{slug}/{slug}.md.`

Done when `docs/prd/INDEX.md` holds the new row with every existing row unchanged, or when the run has stopped.

### Step 8: Print the result

Print this block. Print one earlier PRD line for each earlier entry from Step 4. Leave the line out when Step 4 found no earlier entry.

```
## PRD written

- PRD: docs/prd/{NNN}-{slug}/{slug}.md
- Index: docs/prd/INDEX.md
- Earlier PRD with the same slug: docs/prd/{earlier entry}/
- Status: Draft
- Functional requirements: {count} (P0 {count}, P1 {count}, P2 {count})
- Implementation phases: {count}
- Assumptions marked: {count}
- Inputs needed: {count}
- Review findings fixed: {count}
```

After the block, print three lists, each item with its section. The first list holds each `ASSUMPTION` marker. The second holds each `NEEDS-INPUT` marker, the header ones included. The third holds each finding from Step 6 with its action. Print `none` under a list with no item. End with this line:

```
Next step: run /nq-review-prd on docs/prd/{NNN}-{slug}/{slug}.md
```

Done when the block, the lists and the next step line are printed.

## Constraints

- **One new PRD.** Each run writes one PRD file and changes only that file and `docs/prd/INDEX.md`. Change no source file, test or configuration.
- **No overwrite.** No run changes an earlier PRD or an existing index row.
- **No invented data.** Invent no metric, number, user count or market fact. Content that neither the user nor a read of the code confirmed gets an `ASSUMPTION` marker or a `NEEDS-INPUT` marker.
- **No secret values.** The PRD names the variable or file that holds a secret, never the secret's value.
- **Stop after the PRD.** End the run after Step 8. Start no plan or build, and offer none.
- **No attribution.** The PRD and the index name no tool that wrote them.
