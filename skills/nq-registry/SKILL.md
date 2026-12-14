---
name: nq-registry
description: List, search, register, update, archive and check the custom agents and custom skills recorded in .ngentiq/registry.yml.
when_to_use: Load it to find, record or retire a custom agent or custom skill of the project, and use nq-explain-code to explain an agent file or a skill file.
argument-hint: "[list | search <terms> | register <name> <agent|skill> [key=value ...] | update <name> | archive <name> | check] [flags]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-registry

This skill keeps `.ngentiq/registry.yml`, the project's record of its custom agents and custom skills. It lists and searches the entries, registers, updates or archives one entry, and checks that the file of each entry exists. It changes only `.ngentiq/registry.yml` and never edits or deletes an agent file or a skill file.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `list` | Lists the entries. It is the mode when no argument is given. |
| `search <terms>` | Lists the entries that match every term. A term in double quotes is one term. A term `{search field}:{value}` matches one field. |
| `register <name> <type>` | Adds one entry. `<type>` is `agent` or `skill`. |
| `update <name>` | Changes the fields of one entry. |
| `archive <name>` | Sets the status of one entry to `archived` and keeps the entry. |
| `check` | Checks the fields and the file of every entry. |
| `key=value` | A field value for `register`, such as `description="Lints GraphQL schemas"`. The keys are in `${CLAUDE_SKILL_DIR}/formats.md`. |
| `--type agent`, `--type skill` | Keeps one type in `list`. In `update` and `archive`, it picks the entry when an agent and a skill share an id. |
| `--include-archived` | Shows archived entries in `list` and `search`, which hide them by default. |
| `--page N` | Prints page N of `list`, at 20 rows a page. The default is page 1. |
| `--all` | Prints every row of `list` on one page. |

The first word is the mode, `{mode}`. With no argument, or with a first word that starts with `--`, the mode is `list`. `{id}` is the name typed after `register`, `update` or `archive`. A missing registry file is an empty registry for every mode except `register`, which creates the file.

## Prerequisites

1. No argument is given, or the first word is a mode word or starts with `--`. Otherwise stop and print:

```
ERROR: Unknown mode {typed mode}. The modes are list, search, register, update, archive and check.

Usage: /nq-registry [list | search <terms> | register <name> <agent|skill> [key=value ...] | update <name> | archive <name> | check] [flags]

Examples:
  /nq-registry
  /nq-registry search "python database"
  /nq-registry register lint-graphql skill
  /nq-registry archive release-notes
  /nq-registry check
```

2. The arguments fit the mode. `{problem}` is the first row of this table that applies. When a row applies, stop and print the block below.

| Condition | `{problem}` |
|-----------|-------------|
| `search` has no term | `search needs at least one term` |
| `register` lacks a name or a type | `register needs a name and a type` |
| `update` or `archive` has no name | `{mode} needs a name` |
| A word is left over after the arguments of the mode, or a `key=value` appears outside `register` | `Unexpected word {word}` |
| A flag does not belong to the mode | `{flag} does not apply to {mode}` |
| The type of `register` or the value of `--type` is not `agent` or `skill` | `The type must be agent or skill, not {typed type}` |
| `--page` has no value, or a value that is not a whole number above 0 | `--page needs a whole number above 0` |
| `--page` and `--all` are both given | `--page and --all cannot be used together` |
| A `key=value` has a key that `${CLAUDE_SKILL_DIR}/formats.md` does not list | `Unknown key {key}. The keys are description, author, languages, frameworks, domains, capabilities, tags and path` |
| A `{search field}:{value}` term names a field outside status, type, author, language, framework, domain, capability and tag | `Unknown search field {search field}` |

```
ERROR: {problem}.

Usage: /nq-registry [list | search <terms> | register <name> <agent|skill> [key=value ...] | update <name> | archive <name> | check] [flags]

Examples:
  /nq-registry list --type skill --include-archived
  /nq-registry search tag:backend sql
  /nq-registry register sql-migration-reviewer agent description="Reviews SQL migrations"
  /nq-registry update lint-graphql
```

3. `{id}` is lowercase kebab-case and does not start with `nq-`. This prerequisite applies to `register`. `{problem}` is `The name {id} is not lowercase kebab-case, such as lint-graphql` or `The name {id} starts with nq-, which the product's own skills use`. When the name fails, stop and print:

```
ERROR: {problem}.

Usage: /nq-registry register <name> <agent|skill> [key=value ...]

Examples:
  /nq-registry register lint-graphql skill
```

4. `.ngentiq/registry.yml` parses as YAML and has a list under `agents` and a list under `skills`. This prerequisite applies when the file exists. When the file does not parse, stop and print `ERROR: .ngentiq/registry.yml does not parse as YAML. Fix the file and run the command again. No file changed.` When a list is missing, stop and print `ERROR: .ngentiq/registry.yml lacks the agents list or the skills list. Fix the file and run the command again. No file changed.`

5. `{id}` matches exactly one entry. This prerequisite applies to `update` and `archive`. An entry matches when its `id` equals `{id}`, case ignored. With `--type`, only the list of that type counts. When no entry matches, stop and print:

```
ERROR: No entry has the id {id}. Run /nq-registry list to see the entries.

Usage: /nq-registry {mode} <name>

Examples:
  /nq-registry {mode} lint-graphql
```

When an agent and a skill both match, stop and print:

```
ERROR: An agent and a skill both have the id {id}.

Usage: /nq-registry {mode} <name> --type <agent|skill>

Examples:
  /nq-registry {mode} {id} --type skill
```

When one list holds `{id}` more than once, stop and print `ERROR: The {type} list of .ngentiq/registry.yml holds the id {id} more than once. Fix the file and run the command again. No file changed.` `{type}` is `agent` for the `agents` list and `skill` for the `skills` list.

6. No entry has the id `{id}`, case ignored. This prerequisite applies to `register`, and archived entries count. `{type}` and `{status}` are the type and the status of the matching entry. When an entry has the id, stop and print:

```
ERROR: The id {id} is already registered as a {type} with the status {status}. Run /nq-registry update {id} to change it. No file changed.

Usage: /nq-registry register <name> <agent|skill> [key=value ...]

Examples:
  /nq-registry register {id}-v2 {typed type}
```

## Steps

### Step 1: List the entries

Run this step only for `list`. Stop after it.

Read `.ngentiq/registry.yml`. When the file is missing or holds no entry, print `The registry holds no entries. Run /nq-registry register to add one.` and stop. Otherwise take the entries of `agents` and then of `skills`, in file order. With `--type`, keep that type. Without `--include-archived`, leave out entries whose status is `archived`. When no entry is left, print `No entry matches the filters.` and stop.

Split the entries into pages of 20 rows, unless `--all` is given. When page N does not exist, print the block of Prerequisite 2 with `{problem}` set to `Page {N} does not exist. The list has {pages} pages`. Otherwise print the page in the list table of `${CLAUDE_SKILL_DIR}/outputs.md`.

Done when the table, the no-entries line or the error block is printed.

### Step 2: Search the entries

Run this step only for `search`. Stop after it.

Read `.ngentiq/registry.yml`. A plain term matches an entry when the term appears, case ignored, in `id`, `name`, `description` or an item of a list field. A term `{search field}:{value}` matches the same way in one field. The search fields map to the entry fields of `${CLAUDE_SKILL_DIR}/formats.md` like this: `status`, `type` and `author` to themselves, `language` to `language_specializations`, `framework` to `framework_specializations`, `domain` to `domain_expertise`, `capability` to `capabilities` and `tag` to `tags`.

An entry is a match when every term matches it. Leave out archived entries unless `--include-archived` or a `status:archived` term is given. Print the matches in the list table of `${CLAUDE_SKILL_DIR}/outputs.md`, with no paging. With no match or no registry file, print `No entry matches {terms}.`

Done when the table or the no-match line is printed.

### Step 3: Register the entry

Run this step only for `register`. Stop after it.

Take the field value of each `key=value` argument by the keys of `${CLAUDE_SKILL_DIR}/formats.md`. For each field that no argument gave, ask the user the question from the register questions of `${CLAUDE_SKILL_DIR}/outputs.md`, one question at a time. When the user gives no answer to the description question, print `No description given. No entry registered.` and stop. When the user gives no answer to another question, use the value in the last column of the questions table.

Build the entry in the field order of `${CLAUDE_SKILL_DIR}/formats.md`. `id` and `name` are `{id}`, `type` is the typed type, `version` is `"1.0.0"` and `status` is `"active"`. Both dates are the current date. When `.ngentiq/registry.yml` is missing, Write it in the new file layout of `formats.md` with the entry in its list. Otherwise use Edit to add the entry at the end of its list and set `last_updated` to the current date. An empty list is `[]`, which the entry replaces.

Print the register result of `${CLAUDE_SKILL_DIR}/outputs.md`. When Read finds no file at `artifact_path`, print the missing-file line after the result.

Done when the entry is in `.ngentiq/registry.yml` and the result is printed, or the run has stopped.

### Step 4: Update the entry

Run this step only for `update`. Stop after it.

Print the matched entry in the entry table of `${CLAUDE_SKILL_DIR}/outputs.md`. When its status is `archived`, print `{id} is archived. Set its status to active or deprecated to restore it.` Ask the user each update question of `outputs.md`, one question at a time. An empty answer keeps the field. Refuse a version that is not `MAJOR.MINOR.PATCH`, a status outside the allowed values and an empty description. A refused answer keeps the field.

When no field changed, print the `Kept` line of `outputs.md` for each refused answer, then print `No field changed. No file changed.` and stop. Otherwise use Edit to change the fields in the entry and set its `updated_date` and the file's `last_updated` to the current date. Print the update result of `outputs.md`. When Read finds no file at a changed `artifact_path`, print the missing-file line after the result.

Done when the changed fields are in `.ngentiq/registry.yml` and the result is printed, or the run has stopped.

### Step 5: Archive the entry

Run this step only for `archive`. Stop after it.

When the matched entry's status is `archived`, print `{id} is already archived. No file changed.` and stop. Otherwise use Edit to set the entry's `status` to `"archived"`, and set its `updated_date` and the file's `last_updated` to the current date. Print the archive result of `${CLAUDE_SKILL_DIR}/outputs.md`.

Done when the entry's status reads `"archived"` and the result is printed, or the run has stopped.

### Step 6: Check every entry

Run this step only for `check`. Stop after it.

Read `.ngentiq/registry.yml`. When the file is missing or holds no entry, print `The registry holds no entries. Nothing to check.` and stop. Read `${CLAUDE_SKILL_DIR}/formats.md` in full. For each entry, in both lists and archived entries included, record each issue in this table.

| Issue | Recorded when |
|-------|---------------|
| `file missing` | Read finds no file at `artifact_path` |
| `missing field {field}` | A field is absent, or is empty where `formats.md` allows no empty value |
| `bad {field}` | A field's value is outside the allowed values of `formats.md` |
| `type differs from list` | The `type` is not the type of the list that holds the entry |
| `id starts with nq-` | The `id` starts with `nq-` |
| `duplicate id` | Another entry has the same `id` |

Print the check table of `${CLAUDE_SKILL_DIR}/outputs.md`, with one row line for each entry.

Done when the check table is printed, or the no-entries line is printed.

## Constraints

- **Registry file only.** The skill writes only `.ngentiq/registry.yml`. It never creates, edits, moves or deletes an agent file or a skill file.
- **No entry deleted.** No mode removes an entry from the file. `archive` changes the entry's status and keeps every field.
- **Targeted edits.** Edit changes only the lines of the one entry and the `last_updated` line, and keeps every comment and the order of the entries. Write is used only to create the missing file.
- **No guessed values.** Every field value comes from a `key=value` argument, the user's answer or a default that `formats.md` or `outputs.md` states.
- **One layout.** Every entry the skill writes has every field of `formats.md`, in its order and in its quoting. A double quote inside a value is written as `\"` and a backslash as `\\`.
