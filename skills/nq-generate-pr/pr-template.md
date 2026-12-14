<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->
<!-- The notice above belongs to this template file. Leave it out of every file written from it. -->

# Pull request layout

The text starts with the title line and a blank line. The body follows in the order below. Every section is always present, and the text ends with the last line of the Merge risk section. The Evidence section has two forms, and the text holds the one that applies.

````markdown
{title}

## Summary

{summary}

{visual}

PRD: `{prd path}`
Plan: `{plan path}`

## Changes

- {change}

## Evidence

{evidence}

## Merge risk

Door: {door}. {door reason}
- {door fact}

Blast radius: {count} files outside the change {radius verb}.
{radius limit}
- `{importer}`

Notes:
- {note}
````

| Placeholder | Value |
|-------------|-------|
| `{title}` | The title line that Step 4 builds, under 70 characters |
| `{summary}` | One to three sentences on what the branch does, as the commits and the diff show it. A sentence gives a reason for the change only when a commit message states that reason |
| `{visual}` | At most one visual, by the Visual section below. Without one, the line is left out |
| `{prd path}` | The path given with `--prd`. The line is left out without `--prd` |
| `{plan path}` | The path given with `--plan`. The line is left out without `--plan` |
| `{change}` | One logical change that the diff shows, with the files it touches. Changes to one area sit next to each other |
| `{evidence}` | The form of the Evidence section below that applies |
| `{door}` | `one-way` or `two-way`, as `merge-risk.md` decides it |
| `{door reason}` | For a two-way door, `A revert undoes this change.` For a one-way door, `A revert does not undo this change:` |
| `{door fact}` | One fact that makes the door one-way, with its file or its commit. A two-way door has no such line |
| `{count}` | The count of files in the blast radius |
| `{radius verb}` | `import a changed source file`. When the namespace rule of `merge-risk.md` recorded a language, `import a changed source file or name a changed type` |
| `{radius limit}` | For each language recorded by the namespace rule of `merge-risk.md`: `{language} files count when they name a changed type, by name and with no compiler.` With no such language, the line is left out |
| `{importer}` | The path of one file in the blast radius. The list holds at most ten paths. With more than ten files, a last line says `- and {n} more`. With a count of 0, the list is left out |
| `{note}` | One fact of a kind that the Notes section of `merge-risk.md` lists. With no note, the `Notes:` line and its list are left out |

## Visual

The Summary holds a visual only when the diff adds, moves or removes a file or a step. A step is one entry of an ordered procedure, such as a stage of a pipeline or a numbered step of a document. The visual is plain text in one fenced block of at most 15 lines. It is never a Mermaid diagram or an image. Take the first row that matches.

| The diff | Visual |
|----------|--------|
| Adds, moves or removes a file | A file tree. It shows each folder that holds such a file and, under it, each such file on its own line. A line ends with `added`, `removed` or `moved from {old path}`. It shows no file that the diff only changes. The block is fenced as `text` |
| Adds, moves or removes a step, and no file | A shaped diff. It shows the steps of the one procedure in their new order, one step per line by its name. A line starts with `+` for an added step, `-` for a removed step and a space for a step that stays. A moved step has a `-` line at its old place and a `+` line at its new one. It quotes no line of code. The block is fenced as `diff` |

A tree or a diff that needs more than 15 lines shows the 14 lines nearest the root or the top, and a last line that says how many lines it leaves out.

## Evidence

Evidence is the commands that ran against a change, each with its exit code, as a run recorded them. With `--run`, the section quotes the report of that run and holds this form. `{run folder}` is the run folder written from `tmp/nq-work/` on, such as `tmp/nq-work/P-004-login-audit`, also when `--run` gave a full path. The text holds no path of the machine. `{run commits}` is the text after `Commits:` in the report.

```markdown
Run: `{run folder}`, commits `{run commits}`

| Command | Exit code |
|---------|-----------|
| {command} | {exit code} |

Validation: {validation verdict}
Review: {review verdict}
```

The table is the Deciding commands table of the report, row for row and word for word. An exit code other than 0 stands as the report holds it. `{validation verdict}` and `{review verdict}` are the Verdict cells of the Validation row and the Review row in the report's Validation and review table, word for word. A report with no Deciding commands table gives the line `The report lists no deciding command.` in place of the table. The section shows no result from before the change, because a run records none.

Without `--run`, the section holds this form.

```markdown
No run was given, so this section holds no exit code.

Tests this branch adds or changes:
- `{test file}`: {test change}

Commands the project documents, not run by this skill:
- `{documented command}`
```

| Placeholder | Value |
|-------------|-------|
| `{test file}` | The path of a test file that the diff adds or changes |
| `{test change}` | What the diff adds, changes or removes in that test file |
| `{documented command}` | A test command that the project documents, written as the project writes it |

When the diff adds or changes no test file, the line under `Tests this branch adds or changes:` is `- None in this diff.` When the project documents no test command, the line under `Commands the project documents, not run by this skill:` is `- None documented.`
