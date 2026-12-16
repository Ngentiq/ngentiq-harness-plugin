<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Registry formats

## The registry file

The registry file is `.ngentiq/registry.yml`, a YAML file at the project root. It holds one entry for each custom agent and each custom skill of the project. A custom agent is the file `.claude/agents/{id}.md`. A custom skill is the file `.claude/skills/{id}/SKILL.md`, or `.agents/skills/{id}/SKILL.md` in an Antigravity workspace where `.claude/` does not exist and `.agents/` exists.

The file has these top-level keys, in this order.

| Key | Type | Required | Allowed values |
|-----|------|----------|----------------|
| `registry_version` | string | yes | `"1.0"` |
| `last_updated` | string | yes | A date in the form `YYYY-MM-DD`, the date of the last change to any entry |
| `agents` | list of entries | yes | Entries whose `type` is `agent`. The empty list is `[]`. |
| `skills` | list of entries | yes | Entries whose `type` is `skill`. The empty list is `[]`. |

## Entry fields

Every entry has every field below, in this order. A string value is written in double quotes, except `id`, `name` and `type`. A double quote inside a value is written as `\"` and a backslash as `\\`. A list value is written on one line in square brackets, with each item in double quotes, such as `["SQL", "Python"]`.

| Field | Type | Required | Allowed values |
|-------|------|----------|----------------|
| `id` | string | yes | Lowercase kebab-case, which matches `^[a-z0-9]+(-[a-z0-9]+)*$`. It does not start with `nq-`, because that prefix belongs to the product's own skills. No two entries in the file share an `id`. |
| `name` | string | yes | The display name. A new entry has the same value as `id`. |
| `type` | string | yes | `agent` in the `agents` list, `skill` in the `skills` list |
| `version` | string | yes | A semantic version `MAJOR.MINOR.PATCH`, such as `"1.0.0"`. A new entry has `"1.0.0"`. |
| `author` | string | yes | Any text, or `""` when no author is known |
| `created_date` | string | yes | A date in the form `YYYY-MM-DD`, the day the entry was registered |
| `updated_date` | string | yes | A date in the form `YYYY-MM-DD`, the day the entry last changed |
| `status` | string | yes | `"active"`, `"deprecated"` or `"archived"`. A new entry has `"active"`. |
| `description` | string | yes | One line of text that is not empty |
| `language_specializations` | list of strings | yes | Programming languages, such as `"Python"`, or `[]` |
| `framework_specializations` | list of strings | yes | Frameworks, such as `"React"`, or `[]` |
| `domain_expertise` | list of strings | yes | Areas of work, such as `"api-design"`, or `[]` |
| `capabilities` | list of strings | yes | Capability keywords, such as `"code-review"`, or `[]` |
| `tags` | list of strings | yes | Free keywords, such as `"backend"`, or `[]` |
| `artifact_path` | string | yes | The path of the agent file or skill file, relative to the project root. The default is `.claude/agents/{id}.md` for an agent, and `.claude/skills/{id}/SKILL.md` for a skill, or `.agents/skills/{id}/SKILL.md` when `.claude/` does not exist and `.agents/` exists. |

An archived entry stays in the file with all its fields. Every date is the current date when the entry is written, in the form `YYYY-MM-DD`.

## Keys for register

`/nq-registry register` takes field values as `key=value` arguments. A value that holds spaces is written in double quotes. A list value is written as items separated by commas, such as `languages=SQL,Python`.

| Key | Field |
|-----|-------|
| `description` | `description` |
| `author` | `author` |
| `languages` | `language_specializations` |
| `frameworks` | `framework_specializations` |
| `domains` | `domain_expertise` |
| `capabilities` | `capabilities` |
| `tags` | `tags` |
| `path` | `artifact_path` |

## Example file

```yaml
# Registry of the custom agents and custom skills of this project.
# /nq-registry keeps this file.

registry_version: "1.0"
last_updated: "2026-11-29"

agents:
  - id: sql-migration-reviewer
    name: sql-migration-reviewer
    type: agent
    version: "1.1.0"
    author: "Data team"
    created_date: "2026-10-02"
    updated_date: "2026-11-29"
    status: "active"
    description: "Reviews SQL migrations for locking and rollback problems"
    language_specializations: ["SQL"]
    framework_specializations: []
    domain_expertise: ["database-design"]
    capabilities: ["code-review"]
    tags: ["backend", "database"]
    artifact_path: ".claude/agents/sql-migration-reviewer.md"

skills:
  - id: lint-graphql
    name: lint-graphql
    type: skill
    version: "1.0.0"
    author: ""
    created_date: "2026-11-15"
    updated_date: "2026-11-15"
    status: "active"
    description: "Lints GraphQL schemas and queries"
    language_specializations: ["GraphQL", "TypeScript"]
    framework_specializations: []
    domain_expertise: ["api-design"]
    capabilities: ["linting"]
    tags: ["api"]
    artifact_path: ".claude/skills/lint-graphql/SKILL.md"
  - id: release-notes
    name: release-notes
    type: skill
    version: "1.0.0"
    author: "Platform team"
    created_date: "2026-09-20"
    updated_date: "2026-11-01"
    status: "archived"
    description: "Drafts release notes from merged branches"
    language_specializations: []
    framework_specializations: []
    domain_expertise: ["release"]
    capabilities: []
    tags: []
    artifact_path: ".claude/skills/release-notes/SKILL.md"
```

## New file

When `.ngentiq/registry.yml` does not exist, `/nq-registry register` writes the file in this layout. The new entry then replaces the `[]` of its list, as in the example file.

```yaml
# Registry of the custom agents and custom skills of this project.
# /nq-registry keeps this file.

registry_version: "1.0"
last_updated: "{date}"

agents: []

skills: []
```

`{date}` is the current date in the form `YYYY-MM-DD`.
