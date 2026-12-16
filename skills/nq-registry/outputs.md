<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Registry outputs

## List table

`list` and `search` print entries in this table, one row line for each entry. A list field prints its items joined by a comma and a space, or `none` when it is empty.

```
## Registered agents and skills

| Id | Type | Version | Status | Languages | Domains | Description |
|----|------|---------|--------|-----------|---------|-------------|
| {id} | {type} | {version} | {status} | {language_specializations} | {domain_expertise} | {description} |

Page {page} of {pages}
{shown} entries shown: {agents} agents and {skills} skills. {hidden} archived entries hidden.
```

Print the `Page` line only for `list` when `{pages}` is more than 1 without `--all`. Leave out the sentence about archived entries when `{hidden}` is 0, and with `--include-archived`.

## Entry table

`update` prints the matched entry in this table before its questions.

```
## Entry {id}

| Field | Value |
|-------|-------|
| Id | {id} |
| Name | {name} |
| Type | {type} |
| Version | {version} |
| Author | {author} |
| Status | {status} |
| Created | {created_date} |
| Updated | {updated_date} |
| Description | {description} |
| Languages | {language_specializations} |
| Frameworks | {framework_specializations} |
| Domains | {domain_expertise} |
| Capabilities | {capabilities} |
| Tags | {tags} |
| Path | {artifact_path} |
```

## Questions for register

`register` asks one question for each field that no `key=value` argument gave, in this order.

| Field | Question | When the user gives no answer |
|-------|----------|-------------------------------|
| `description` | "Give a one-line description of {id}." | The run stops with no change |
| `author` | "Who is the author of {id}? Leave it empty to skip." | `""` |
| `language_specializations` | "Which programming languages does {id} cover, separated by commas?" | `[]` |
| `framework_specializations` | "Which frameworks does {id} cover, separated by commas?" | `[]` |
| `domain_expertise` | "Which areas of work does {id} cover, separated by commas?" | `[]` |
| `capabilities` | "Which capability keywords describe {id}, separated by commas?" | `[]` |
| `tags` | "Which tags describe {id}, separated by commas?" | `[]` |
| `artifact_path` | "What is the path of the {type} file? The default is {default path}." | `{default path}` |

`{default path}` is `.claude/agents/{id}.md` for an agent, and `.claude/skills/{id}/SKILL.md` for a skill, or `.agents/skills/{id}/SKILL.md` when `.claude/` does not exist and `.agents/` exists.

## Questions for update

`update` asks one question for each field, in this order. Each question shows the current value. An empty answer or the current value keeps the field. The answer `none` empties `author` or a list field.

| Field | Question |
|-------|----------|
| `version` | "Version of {id} (current: {version})? Give MAJOR.MINOR.PATCH." |
| `status` | "Status of {id} (current: {status})? Give active, deprecated or archived." |
| `description` | "Description of {id} (current: {description})?" |
| `author` | "Author of {id} (current: {author})?" |
| `language_specializations` | "Languages of {id}, separated by commas (current: {language_specializations})?" |
| `framework_specializations` | "Frameworks of {id}, separated by commas (current: {framework_specializations})?" |
| `domain_expertise` | "Areas of work of {id}, separated by commas (current: {domain_expertise})?" |
| `capabilities` | "Capability keywords of {id}, separated by commas (current: {capabilities})?" |
| `tags` | "Tags of {id}, separated by commas (current: {tags})?" |
| `artifact_path` | "Path of the {type} file of {id} (current: {artifact_path})?" |

## Register result

```
## Entry registered

| Field | Value |
|-------|-------|
| Id | {id} |
| Type | {type} |
| Version | 1.0.0 |
| Status | active |
| Path | {artifact_path} |

.ngentiq/registry.yml updated.
```

When the file at `{artifact_path}` does not exist, print `The file {artifact_path} does not exist yet. /nq-registry check reports the entry until the file exists.` after the block.

## Update result

```
## Entry {id} updated

| Field | Before | After |
|-------|--------|-------|
| {field} | {old value} | {new value} |

.ngentiq/registry.yml updated.
```

Print one row line for each field that changed. After the block, print `Kept {field} because {answer} is not an allowed value.` for each answer that Step 4 refused. The missing-file line for a changed `{artifact_path}` is `The file {artifact_path} does not exist.`

## Archive result

```
## Entry {id} archived

| Field | Value |
|-------|-------|
| Id | {id} |
| Previous status | {old status} |
| New status | archived |

The entry stays in .ngentiq/registry.yml. list and search hide it unless --include-archived is given.
```

## Check table

```
## Registry check

| Id | Type | Status | File | Issues |
|----|------|--------|------|--------|
| {id} | {type} | {status} | {file state} | {issues} |

{passed} of {total} entries passed. {issue count} issues found.
```

`{file state}` is `exists` or `missing`. `{issues}` lists the entry's issues separated by semicolons, or `none`. When every entry passes, the last line is `All {total} entries passed.`
