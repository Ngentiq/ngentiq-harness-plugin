---
name: nq-list-capabilities
description: List the plugin's skills and the project's custom skills, with the command, source, arguments, starter and description of each.
disable-model-invocation: true
argument-hint: "[word]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-list-capabilities

This skill prints one table of the plugin's skills and the project's custom skills, sorted by name. An optional word limits the table to the skills that mention the word. The skill reads files and prints text, and it never changes a file.

**Arguments**: $ARGUMENTS

## Prerequisites

1. The arguments hold at most one word. Otherwise stop and print:

```
ERROR: Give at most one word, not {arguments}.

Usage: /nq-list-capabilities [word]

Examples:
  /nq-list-capabilities
  /nq-list-capabilities registry
```

## Steps

### Step 1: Find the installed skills

Claude lists the files that match `${CLAUDE_PLUGIN_ROOT}/skills/*/SKILL.md`, the plugin's skills, and the files that match `.claude/skills/*/SKILL.md` or `.agents/skills/*/SKILL.md`, the project's custom skills. Each listed file is one installed skill file. Its source is `ngentiq` for a file under `${CLAUDE_PLUGIN_ROOT}/skills/` and `project` for a file under `.claude/skills/` or `.agents/skills/`. When no file matches, Claude prints the line below and stops.

```
No skills are installed.
```

Done when Claude holds the list of skill files with the source of each, or has printed the line above and stopped.

### Step 2: Read the frontmatter of each skill file

Claude reads each skill file with Read and takes these keys from its frontmatter.

| Key | Use |
|-----|-----|
| `name` | The command, written as `/{name}` |
| `argument-hint` | The arguments column, left empty when the key is missing |
| `disable-model-invocation` | The starter, shown in the `Started by` column: `user only` when the value is `true`, otherwise `user or Claude` |
| `description` | The description column, left empty when the key is missing |

A skill file is unreadable when its frontmatter is missing or has no `name`. Claude sets each unreadable skill file aside by its path.

Done when every skill file has its four values or is set aside as unreadable.

### Step 3: Filter by the word

The argument is the word `{word}`. Claude keeps only the skills with the word in their `name` or `description`, without regard to case. With no argument, Claude keeps every skill. When the word matches no skill, Claude prints the line below and skips Step 4.

```
No installed skill matches "{word}".
```

Done when the kept skills are known, or the no-match line is printed.

### Step 4: Print the table

Claude prints the kept skills as one table, sorted by `name`, in the layout below.

```
| Command | Source | Arguments | Started by | Description |
|---------|--------|-----------|------------|-------------|
| `/{name}` | {source} | {argument-hint} | {starter} | {description} |
```

`{source}` is the source from Step 1. Claude Code lists a skill whose source is `ngentiq` as `ngentiq:{name}`, and the user starts it as `/{name}`. When the same `name` comes from both sources, Claude adds `(same name in both)` to the `{source}` cell of each of its rows. Claude writes each `|` inside a cell value as `\|`.

After the table, Claude lists each unreadable skill file by its path.

```
Unreadable:
- {path}
```

Claude leaves out the `Unreadable` list when no skill file is unreadable.

Done when the table is printed with one row per kept skill, and every unreadable skill file is listed by its path.

## Constraints

- **Read only.** Claude writes no file and changes nothing in the project.
- **Installed files only.** Claude lists only the skill files that Step 1 listed, and adds none from memory.
