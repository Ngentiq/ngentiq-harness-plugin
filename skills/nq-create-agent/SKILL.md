---
name: nq-create-agent
description: Create a custom agent file at .claude/agents/{name}.md from what the user describes and add the agent to .ngentiq/registry.yml.
disable-model-invocation: true
argument-hint: "<name> [role]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-create-agent

This skill takes an agent name and a description of the agent's work. It writes the agent file `.claude/agents/{name}.md` in one fixed layout and adds an entry for the agent to `.ngentiq/registry.yml`. It never overwrites an existing agent file and never creates an agent whose name starts with `nq-`.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `<name>` | The first word. It is the agent name `{name}` and the file name without `.md`. |
| `[role]` | The words after the name. They describe the work of the agent and form `{role}`. Without them, Step 1 asks for `{role}`. |

## Prerequisites

1. A name is given. Otherwise stop and print:

```
ERROR: No agent name given.

Usage: /nq-create-agent <name> [role]

Examples:
  /nq-create-agent sql-migration-reviewer "Reviews SQL migrations for locking and rollback problems"
  /nq-create-agent api-designer
```

2. `{name}` holds only lowercase letters, digits and hyphens, and matches `^[a-z0-9]+(-[a-z0-9]+)*$`. Otherwise stop and print:

```
ERROR: The name {name} is not lowercase letters, digits and hyphens, such as sql-migration-reviewer.

Usage: /nq-create-agent <name> [role]

Examples:
  /nq-create-agent sql-migration-reviewer
  /nq-create-agent react-ui-builder "Builds React components from design notes"
```

3. `{name}` does not start with `nq-`. Otherwise stop and print:

```
ERROR: The name {name} starts with nq-, which the product's own skills use.

Usage: /nq-create-agent <name> [role]

Examples:
  /nq-create-agent migration-reviewer
```

4. No file exists at `.claude/agents/{name}.md`. Read the path to check it. When a file exists, stop and print:

```
ERROR: .claude/agents/{name}.md already exists. Choose another name, or edit the file by hand. No file changed.

Usage: /nq-create-agent <name> [role]

Examples:
  /nq-create-agent {name}-v2
```

5. `.ngentiq/registry.yml` parses as YAML and has a list under `agents` and a list under `skills`. This prerequisite applies when the file exists. When the file does not parse, stop and print `ERROR: .ngentiq/registry.yml does not parse as YAML. Fix the file and run the command again. No file changed.` When a list is missing, stop and print `ERROR: .ngentiq/registry.yml lacks the agents list or the skills list. Fix the file and run the command again. No file changed.`

6. No entry in `.ngentiq/registry.yml` has the id `{name}`, case ignored. Entries in both lists count, and archived entries count. `{type}` and `{status}` are the type and the status of the matching entry. When an entry has the id, stop and print:

```
ERROR: The id {name} is already in .ngentiq/registry.yml as a {type} with the status {status}. Choose another name. No file changed.

Usage: /nq-create-agent <name> [role]

Examples:
  /nq-create-agent {name}-v2
```

## Steps

### Step 1: Gather the agent's details

When `{role}` is empty, ask the user "What work should {name} do?" When `{role}` names no task for the agent, ask the user "Which task should Claude hand to {name}?" and add the answer to `{role}`. When the user gives no answer to either question, stop and print `No description of the agent's work given. No file changed.`

Then ask the user each question below, one question at a time. Take the value in the last column when the user gives no answer. An answer that splits into items is split at the commas, with spaces trimmed.

| Value | Question | When the user gives no answer |
|-------|----------|-------------------------------|
| `{tools}` | "Should {name} be limited to a list of tools? Give the tool names separated by commas, or leave it empty to give it every tool." | No `tools` key |
| `{model}` | "Should {name} run on a named model? Give the model name, or leave it empty." | No `model` key |
| `{author}` | "Who is the author of {name}?" | `""` |
| `{languages}` | "Which programming languages does {name} work in, separated by commas?" | `[]` |
| `{frameworks}` | "Which frameworks does {name} work with, separated by commas?" | `[]` |
| `{domains}` | "Which areas of work does {name} cover, separated by commas?" | `[]` |
| `{capabilities}` | "Which capability keywords describe {name}, separated by commas?" | `[]` |
| `{tags}` | "Which tags describe {name}, separated by commas?" | `[]` |

A tool item that holds more than a tool name, such as `Bash(git log)`, keeps only the tool name, such as `Bash`.

Done when `{role}` names a task and every value in the table is set, or the run has stopped.

### Step 2: Write the agent file

Read `${CLAUDE_SKILL_DIR}/agent-template.md` in full. Write the description of the agent from `{role}` as one or two sentences that say when Claude should hand work to the agent. That text is `{description}`. Write it on one line.

Build the agent file in the layout of `agent-template.md`. Fill the frontmatter with `{name}` and `{description}`, with `{description}` in double quotes and each `"` in it written as `\"` and each `\` as `\\`. Add `tools` only when the user gave `{tools}`. Add `model` only when the user gave `{model}`. Write the Role section and the Output format section from `{role}`. Write the Domain knowledge section and the Return format section from their fixed text. Fill `{language list}` from `{languages}` and `{framework list}` from `{frameworks}`, as `agent-template.md` states.

Write the file to `.claude/agents/{name}.md`. The Write tool creates `.claude/agents/` when the folder is missing. When the write fails, print `ERROR: .claude/agents/{name}.md could not be written: {error}. No file changed.` and stop.

Done when the agent file `.claude/agents/{name}.md` exists, or the run has stopped.

### Step 3: Add the registry entry

Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-registry/formats.md` in full. When the file is missing, print `The registry entry was not written because ${CLAUDE_PLUGIN_ROOT}/skills/nq-registry/formats.md is missing.` and go to Step 4.

Build the entry with every field of `formats.md`, in its field order, its quoting and its allowed values. Fill the fields like this.

| Field | Value |
|-------|-------|
| `id`, `name` | `{name}` |
| `type` | `agent` |
| `version` | `"1.0.0"` |
| `author` | `{author}` |
| `created_date`, `updated_date` | The current date in the form `YYYY-MM-DD` |
| `status` | `"active"` |
| `description` | `{description}`, with each double quote in it written as `\"` and each backslash as `\\` |
| `language_specializations` | `{languages}` |
| `framework_specializations` | `{frameworks}` |
| `domain_expertise` | `{domains}` |
| `capabilities` | `{capabilities}` |
| `tags` | `{tags}` |
| `artifact_path` | `".claude/agents/{name}.md"` |

When `.ngentiq/registry.yml` is missing, Write the file in the new file layout of `formats.md`, with the entry in place of the `[]` of `agents`. Otherwise use Edit to add the entry at the end of the `agents` list and set `last_updated` to the current date. An `agents` list that reads `[]` gets the entry in place of the `[]`. Edit changes no other entry and keeps every comment. When Write or Edit fails, print `The registry entry was not written: {error}.` and go to Step 4.

Done when `.ngentiq/registry.yml` holds the entry, or a not-written line is printed.

### Step 4: Check the agent file and print the result

Read `.claude/agents/{name}.md` and check the file against each line under Checks in `${CLAUDE_SKILL_DIR}/agent-template.md`. Fix each failed check with Edit, then read the file and check it again. When a check still fails after that one round, print `ERROR: .claude/agents/{name}.md fails the check: {check}.` and stop with no further change.

When every check passes, print this block. The registry line is `Added to .ngentiq/registry.yml.` when Step 3 wrote the entry. It is `Not written.` when Step 3 printed a line that starts with `The registry entry was not written`. The tools line is `every tool` without `{tools}`, and the model line is `not set` without `{model}`.

```
## Agent created

- Name: {name}
- File: .claude/agents/{name}.md
- Tools: {tools}
- Model: {model}
- Registry: {registry line}

Claude Code loads agents at the start of a session, so {name} is available from the next session.
```

Done when every check in `agent-template.md` passes for `.claude/agents/{name}.md` and the block is printed, or the run has stopped.

## Constraints

- **No overwrite.** The skill never writes over an existing file at `.claude/agents/{name}.md`.
- **No nq- names.** The skill never creates an agent whose name starts with `nq-`.
- **Two files only.** The skill writes only `.claude/agents/{name}.md` and `.ngentiq/registry.yml`.
- **No other skill or command.** The skill writes the registry entry itself, starts no other skill and runs no shell command.
- **No guessed values.** Every value comes from the arguments, the user's answers or a default that this file states.
- **No attribution.** The agent file names no tool that wrote it.
