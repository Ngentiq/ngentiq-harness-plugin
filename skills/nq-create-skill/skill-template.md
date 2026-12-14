<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->
<!-- The notice above belongs to this template file. Leave it out of every file written from it. -->

# Custom skill layout

A custom skill is one folder, `.claude/skills/{name}/`, that holds `SKILL.md`. Every `SKILL.md` is built from the elements below, in this order, under these names. A skill leaves out an element it does not need. It adds no element of its own, renames none and moves none.

## Elements

| # | Element | Required | Leave it out when |
|---|---------|----------|-------------------|
| 1 | Frontmatter | yes | never |
| 2 | Title | yes | never |
| 3 | Purpose | yes | never |
| 4 | Arguments | no | the skill takes no argument |
| 5 | Prerequisites | no | nothing has to be true before Step 1 |
| 6 | Steps | yes | never |
| 7 | Verdict | no | the skill does not pass or fail anything |
| 8 | Constraints | no | no rule holds across more than one step |

## The file

````markdown
---
name: {name}
description: {What the skill does, in one sentence.}
when_to_use: {When Claude should load it, in one sentence. Name the nearest other skill and what sends work there.}
argument-hint: {the arguments, as the user types them}
allowed-tools: {the tools the skill may use without asking}
---

# {name}

{Purpose: one to three sentences. What goes in, what comes out, and what the skill never does.}

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `{argument}` | {what it selects, and its default} |

## Prerequisites

1. {A condition that must hold before Step 1.} Otherwise stop and print:

```
ERROR: {what is missing}.

Usage: /{name} {arguments}

Examples:
  /{name} {a real example}
```

## Steps

### Step 1: {What the step does, starting with a verb}

{The instructions of the step.}

Done when {a state that can be checked}.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | {the condition} |
| `FAIL` | {the condition} |
| `ERROR` | {the condition} |

## Constraints

- **{The rule, in a few words.}** {What it requires, in one or two sentences.}
````

## Rules for each element

1. **Frontmatter.** The keys appear in the order shown. `name` is the folder's name. A skill that only the user may start has `disable-model-invocation: true` in place of `when_to_use`. Every skill has one of the two and never both. `argument-hint` is present exactly when the Arguments element is. `when_to_use` names another skill only when that skill exists. `allowed-tools` is one line: a list in square brackets with each entry in double quotes, such as `["Write", "Bash(git status)"]`. It is left out when the skill needs no grant. `context: fork` is the last key, for a skill that runs apart from the conversation.
2. **Title.** The title is the skill's name, exactly as in `name`.
3. **Purpose.** Plain sentences directly under the title, with no heading.
4. **Arguments.** The `**Arguments**: $ARGUMENTS` line comes first. The table follows when there is more than one argument or flag.
5. **Prerequisites.** A numbered list. A prerequisite that the user can fix by typing the command differently prints the `ERROR:` block with `Usage:` and `Examples:`. Any other prerequisite states the condition and what to print when it fails.
6. **Steps.** Each step is `### Step N: {title}`, numbered from 1 with no gaps and no lettered sub-steps. Each step ends with one `Done when` line. Each step fits on one screen.
7. **Verdict.** The values are `PASS`, `FAIL` and `ERROR`, with a reason in parentheses where one is needed. The line is the last line the skill prints. A skill with this element prints `Verdict: ERROR` with its reason after the `ERROR:` text of a failed prerequisite.
8. **Constraints.** One bullet per rule, in the form shown.

## Frontmatter facts

| Key | Fact |
|-----|------|
| `name` | The name of the skill and of its folder. The user starts the skill as `/{name}`. |
| `description` | Claude Code shows it in the skill listing. |
| `when_to_use` | Claude Code adds it to `description` in the skill listing. The two together are cut off at 1,536 characters. |
| `disable-model-invocation` | With `true`, only the user starts the skill. Claude never loads it on its own. |
| `argument-hint` | Claude Code shows it after `/{name}` while the user types. |
| `allowed-tools` | The listed tools run without a permission prompt for the turn. The list never restricts the other tools. Reading, listing and searching files inside the project need no grant. |
| `context` | With `fork`, the skill runs apart from the conversation and returns its result once. A forked skill cannot ask the user a question. |

A `SKILL.md` stays under 500 lines.

## Checks

A `SKILL.md` follows this layout when all of these hold:

- Its second-level headings are a subset of `Prerequisites`, `Steps`, `Verdict` and `Constraints`, in that order, and `Steps` is among them.
- Its first-level heading equals `name`.
- Its frontmatter keys are a subset of the keys above, in the order above, with exactly one of `when_to_use` and `disable-model-invocation`.
- Each skill that `when_to_use` names exists under `.claude/skills/` or under the plugin's `skills/` folder.
- `argument-hint` is present exactly when the `**Arguments**: $ARGUMENTS` line is.
- Every third-level heading under `Steps` has the form `Step N: {title}`, the steps are numbered from 1 with no gap, and every step ends with a `Done when` line.
- `description` and `when_to_use` together hold at most 1,536 characters.
- The file has fewer than 500 lines.
