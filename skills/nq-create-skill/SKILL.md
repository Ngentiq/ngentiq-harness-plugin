---
name: nq-create-skill
description: Create a custom skill at .claude/skills/{name}/SKILL.md or .agents/skills/{name}/SKILL.md from the user's description and add its entry to .ngentiq/registry.yml.
disable-model-invocation: true
argument-hint: "<name> [description]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-create-skill

This skill takes a skill name and a description, and writes one custom skill to `{skills dir}/{name}/SKILL.md` in one fixed layout. `{skills dir}` is `.claude/skills` by default, or `.agents/skills` in an Antigravity workspace where `.claude/` does not exist and `.agents/` exists. It then adds an entry for the skill to `.ngentiq/registry.yml`. It never overwrites an existing skill and never creates a skill whose name starts with `nq-`.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `<name>` | The name of the new skill and of its folder. It is required. |
| `[description]` | What the skill does, in one sentence in double quotes. Without it, Step 1 asks the user. |

`{name}` is the first word of the arguments. `{description}` is the text after it, or the user's answer in Step 1.

## Prerequisites

1. A name is given. Otherwise stop and print:

```
ERROR: No skill name given.

Usage: /nq-create-skill <name> [description]

Examples:
  /nq-create-skill lint-markdown "Lint the markdown files against the style rules"
  /nq-create-skill release-checklist
```

2. `{name}` is lowercase kebab-case and does not start with `nq-`. Lowercase kebab-case means lowercase letters and digits in groups joined by single hyphens, such as `lint-markdown`. `{problem}` is `The name {name} is not lowercase kebab-case, such as lint-markdown` or `The name {name} starts with nq-, which the product's own skills use`. When the name fails, stop and print:

```
ERROR: {problem}.

Usage: /nq-create-skill <name> [description]

Examples:
  /nq-create-skill lint-markdown
```

3. No folder exists at `{skills dir}/{name}/`. List the folder `{skills dir}/{name}/` itself to check it. When the folder exists, whether or not it holds files, stop and print:

```
ERROR: The folder {skills dir}/{name}/ already exists. Pick another name. No file changed.

Usage: /nq-create-skill <name> [description]

Examples:
  /nq-create-skill {name}-v2
```

4. `.ngentiq/registry.yml` parses as YAML and has a list under `agents` and a list under `skills`. This prerequisite applies when the file exists. When the file does not parse, stop and print `ERROR: .ngentiq/registry.yml does not parse as YAML. Fix the file and run the command again. No file changed.` When a list is missing, stop and print `ERROR: .ngentiq/registry.yml lacks the agents list or the skills list. Fix the file and run the command again. No file changed.`

5. No entry of `.ngentiq/registry.yml` has the id `{name}`, case ignored. Entries in both lists count, archived entries included. This prerequisite applies when the file exists. `{type}` and `{status}` are the type and the status of the matching entry. When an entry has the id, stop and print:

```
ERROR: The id {name} is already registered as a {type} with the status {status}. Pick another name. No file changed.

Usage: /nq-create-skill <name> [description]

Examples:
  /nq-create-skill {name}-v2
```

## Steps

### Step 1: Gather the content of the skill

Read `{description}` and any steps it names. Ask the user each question of this table whose condition holds, in table order. Ask one question at a time with `AskUserQuestion`.

| Topic | Condition | Question | When the user gives no answer |
|-------|-----------|----------|-------------------------------|
| Description | No `[description]` argument was given | "What does {name} do, in one sentence?" | Stop and print `No description given. No file changed.` |
| Steps | `{description}` names no steps | "What does {name} do, step by step?" | Stop and print `No steps given. No file changed.` |
| Starter | Always | "May Claude load {name} on its own, or does only the user start it with /{name}?" | Only the user starts it |
| When to load | The user answered that Claude may load the skill | "When should Claude load {name}, and which other skill is the nearest?" | Only the user starts it |
| Arguments | The steps do not settle which arguments the skill takes | "Which arguments does {name} take, and which of them are required?" | The skill takes no argument |
| Separate run | The steps ask the user nothing | "Should {name} run apart from the conversation and return its result once?" | The skill runs in the conversation |

When `{description}` holds more than one sentence, keep the first sentence as `{description}` and treat the rest as steps. When a step names no end state that a reader can check, ask the user for one. When the user gives no answer to that question, stop and print `ERROR: Step {N} of {name} has no state that ends it. No file changed.`

List the tools and shell commands that the steps run.

Done when every question whose condition holds has an answer or its default, and every step has an end state, or the run has stopped.

### Step 2: Write the skill file

Read `${CLAUDE_SKILL_DIR}/skill-template.md`, `${CLAUDE_SKILL_DIR}/authoring-rules.md` and `${CLAUDE_PLUGIN_ROOT}/skills/nq-write-plain/rules.md` in full. Build the text of the new skill in the layout of `skill-template.md`, from the arguments and the answers of Step 1. Follow every rule of `authoring-rules.md` and `rules.md`.

| Element | Content |
|---------|---------|
| Frontmatter | `name` is `{name}` and `description` is `{description}`. `when_to_use` holds the answer to the when-to-load question. Write the values of `description` and `when_to_use` in double quotes, with each `"` in them written as `\"` and each `\` as `\\`. A skill that only the user starts has `disable-model-invocation: true` in its place. `argument-hint` lists the arguments from Step 1. `allowed-tools` lists the tools from Step 1 that would otherwise prompt. `context: fork` is present when the user chose a separate run. |
| Title | `# {name}` |
| Purpose | One to three sentences from `{description}` and the steps. They state the input, the output and the actions that the skill never takes. |
| Arguments | The arguments from Step 1, present only when the skill takes one |
| Prerequisites | One prerequisite for each required argument, with the `ERROR:` block of `skill-template.md`. Add a prerequisite for each condition that the user's steps need at their start. |
| Steps | One `### Step N: {title}` for each step that the user gave, in the user's order. Each step ends with `Done when` and its end state from Step 1. |
| Verdict | Present only when the skill passes or fails something |
| Constraints | One bullet for each rule from the user's answers that holds across more than one step |

Write the text to `{skills dir}/{name}/SKILL.md` with Write. Write creates the missing folders. When Write fails, print `ERROR: {skills dir}/{name}/SKILL.md was not written: {write error}. No file changed.` and stop.

Done when `{skills dir}/{name}/SKILL.md` exists, or the run has stopped.

### Step 3: Add the registry entry

Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-registry/formats.md`. When the file is missing, set `{registry line}` to `The registry entry was not written because ${CLAUDE_PLUGIN_ROOT}/skills/nq-registry/formats.md is missing.` and go to Step 4.

Build the entry with every field of `formats.md`, in its field order and its quoting. Set the fields to these values.

| Field | Value |
|-------|-------|
| `id`, `name` | `{name}` |
| `type` | `skill` |
| `version` | `"1.0.0"` |
| `author` | `""` |
| `created_date`, `updated_date` | The current date in the form `YYYY-MM-DD` |
| `status` | `"active"` |
| `description` | `{description}`, with each double quote in it written as `\"` and each backslash as `\\` |
| Every list field | `[]` |
| `artifact_path` | `"{skills dir}/{name}/SKILL.md"` |

When `.ngentiq/registry.yml` is missing, Write it in the new file layout of `formats.md` with the entry in the `skills` list. Otherwise use Edit to add the entry at the end of the `skills` list and set `last_updated` to the current date. An empty `skills` list is `[]`, which the entry replaces. Set `{registry line}` to `Entry added to .ngentiq/registry.yml.` When Write or Edit fails, set `{registry line}` to `The registry entry was not written: {write error}.`

Done when the entry is in `.ngentiq/registry.yml` or `{registry line}` says why it is not.

### Step 4: Check the skill file and print the result

Read `{skills dir}/{name}/SKILL.md`. Test it against every check under Checks in `${CLAUDE_SKILL_DIR}/skill-template.md`. The plugin's `skills/` folder is `${CLAUDE_PLUGIN_ROOT}/skills/`. Fix each failed check with Edit, then read the file and test it again. When a check still fails after that one round, print `ERROR: {skills dir}/{name}/SKILL.md fails the check: {check}.` and stop with no further change.

When every check holds, print this block. `{starter}` is `the user only` or `the user or Claude`.

```
## Skill created

- Skill: {skills dir}/{name}/SKILL.md
- Started by: {starter}
- Registry: {registry line}

Run /{name} to try the skill. Run /nq-registry update {name} to add its author, tags and other fields.
```

Print the sentence `Run /nq-registry update {name} to add its author, tags and other fields.` only when Step 3 wrote the entry.

Done when every check of `skill-template.md` holds for the file and the block is printed, or the run has stopped.

## Constraints

- **No overwrite.** The skill never writes into an existing skill folder.
- **No `nq-` names.** The skill never creates a skill whose name starts with `nq-`.
- **Two files only.** The skill writes `{skills dir}/{name}/SKILL.md` and `.ngentiq/registry.yml`, and no other file.
- **Entry written directly.** The skill writes the registry entry with Write or Edit and never uses the Skill tool.
- **Targeted registry edits.** Edit changes only the lines of the new entry and the `last_updated` line, and keeps every comment and every other entry.
- **No invented behavior.** Every step of the new skill comes from `{description}` and the user's answers.
- **No attribution.** The new skill names no tool that wrote it.
