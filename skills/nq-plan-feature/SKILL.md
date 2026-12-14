---
name: nq-plan-feature
description: Turn a feature description into a written plan of the files to change, the impact on other code, the tests and the build steps.
when_to_use: Load it to plan a described feature against the code before work starts, and use nq-research for an open question needing findings before any plan.
argument-hint: "<feature description>"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-plan-feature

This skill takes a feature description and writes one plan to `plans/P-{NNN}-{slug}/plan.md` in the project. The plan lists the files to change or create, the impact of each change on other code, the tests to write and the build steps. The skill writes only the plan file and changes no code.

**Arguments**: $ARGUMENTS

## Prerequisites

1. A feature description is given as the argument. Otherwise stop and print:

```
ERROR: No feature description given.

Usage: /nq-plan-feature <feature description>

Examples:
  /nq-plan-feature add a login flow with email and password
  /nq-plan-feature move user preferences from local storage to the database
```

## Steps

### Step 1: Clarify the feature

Read the feature description. Check that it names at least one behaviour to build, such as a command, a screen, an endpoint or a rule. A description with no such behaviour is too vague to plan. Ask the user for the behaviour with `AskUserQuestion`. When the user gives no answer, stop and print `ERROR: The feature description names no behaviour to build.`

Then check the description for open points that change the plan, such as scope, the users of the feature or a choice between two designs. Ask the user about each open point with `AskUserQuestion`, one question at a time. Ask nothing that the code can answer. Record each point that the user leaves unanswered as an open question for the plan.

Done when the description names a behaviour, with every open point answered or recorded as an open question, or when the run has stopped.

### Step 2: Read the project context

Read `CLAUDE.md`, `README.md` and `CONTRIBUTING.md` at the project root when they exist. Read each architecture, testing or style document that one of those files names. These documents give the layer boundaries, naming rules and test layout that the plan follows. A missing file leaves its part of the context empty and stops nothing.

Done when each of these files that exists is read.

### Step 3: List the requirements

Write down each requirement of the feature from the description and the answers from Step 1. Number the requirements `R1`, `R2` and so on. Give each requirement a type of functional, non-functional or constraint. Give each requirement a priority of must-have, should-have or nice-to-have. Invent no requirement that the description and the answers do not support. Record each gap as an open question.

Done when every requirement has a number, a type and a priority, and every gap is an open question.

### Step 4: Analyze the impact

Find the code that each requirement touches. Do the analysis yourself when it fits in a handful of tool calls. Otherwise spawn `Explore` agents with the `Agent` tool, in parallel, at most four and one per area below. Each agent's kind of work is scout. Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/models.md` and pass the model and the effort that it gives for that kind. Spawn an agent only for an area that the feature touches.

| Area | What the agent looks for |
|------|--------------------------|
| Entry points | Routes, handlers, commands and screens in the feature's domain |
| Data model | Schemas, migrations, models and types in the feature's domain |
| Logic | Services and domain code to extend, with their patterns |
| Integrations | Network services, queues and APIs that the feature calls |

Each agent's prompt says that the agent reads files and changes no file. Each agent returns the files of its area with their roles, the patterns to follow, the extension points for the feature and any conflict. When an agent fails, analyze its area yourself.

For each file to change, search the file text of the project for its callers and importers. Those callers and importers are the code that the change affects. Find the tests that cover each file to change.

Done when every area that the feature touches has its files, patterns, extension points, callers and tests listed.

### Step 5: Verify every name in the plan

List every file, function, configuration key and command flag that the plan will name. Confirm each name on disk with a read or a text search. Note the `path:line` of each read. An agent's finding from Step 4 is not a read.

Label a name `HYPOTHESIS` when no read confirms it. Add the file that would settle the name. A file that the plan creates needs no label. The existing files around a new file still need a read or a label.

Done when every name that the plan will use has a `path:line` or the `HYPOTHESIS` label.

### Step 6: Write the plan

Run `ls plans` to list the plan folders. Find the highest number among the folder names of the form `P-`, then digits, then a hyphen. The plan number `{NNN}` is that number plus one, padded with zeros to three digits. When `plans/` is missing or holds no such folder, `{NNN}` is `001`. This skill lists the `plans/` folder of the folder the session started in, and it commits nothing. `nq-implement` takes the same rule and lists the `plans/` folder where its run keeps the plan folders.

Write a feature title `{feature title}` of a few words from the description. Make the slug `{slug}` from `{feature title}`. Lowercase the title. Replace each character other than a letter or digit with a hyphen. Collapse repeated hyphens, and trim hyphens from both ends. Cut the slug to at most 40 characters at the last whole word. When the result is empty, the slug is `feature`.

A listed folder that ends in `-{slug}` holds an earlier plan with the same slug. Leave each earlier folder untouched. Write the new plan under `{NNN}`, and keep each earlier folder's name for Step 7.

Read `${CLAUDE_SKILL_DIR}/plan-template.md` in full. Write the plan to `plans/P-{NNN}-{slug}/plan.md` in the layout of `plan-template.md`. Fill it with the requirements from Step 3, the findings from Step 4 and the labels from Step 5. Write each secret value as the name of the variable or file that holds the value.

Done when `plans/P-{NNN}-{slug}/plan.md` exists in the layout of `plan-template.md`.

### Step 7: Print the result

Print this block. Print one earlier plan line for each earlier folder from Step 6. Leave the line out when Step 6 found no earlier folder.

```
## Feature plan written

- Plan: plans/P-{NNN}-{slug}/plan.md
- Earlier plan with the same slug: plans/{earlier folder}/
- Requirements: {count}
- Files to change: {count}
- Files to create: {count}
- Build steps: {count}
- Planned tests: {count}
- Hypotheses: {count}
- Open questions: {count}
```

Done when the block is printed.

## Constraints

- **Plan only.** Change no source file, test or configuration. The one file that the skill writes is `plans/P-{NNN}-{slug}/plan.md`.
- **Stop after the plan.** End the run after Step 7. Start no build, and offer none.
- **Facts from the code.** The impact analysis states what the code holds now, with a `path:line` or the `HYPOTHESIS` label for each name. The build steps state the work to do.
- **No overwrite.** Every run writes a new numbered folder, and no run changes an earlier plan.
- **No attribution.** The plan names no tool that wrote it.
