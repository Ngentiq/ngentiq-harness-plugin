---
name: nq-setup-lint
description: Register the lint command that each project folder already declares as a lint-* entry in verification.check_commands of .ngentiq/config.yml.
when_to_use: Load it for a request to set up a lint gate, or when .ngentiq/config.yml has no lint-* check command, and send the running of lint commands to nq-lint-standards.
argument-hint: "[--dry-run]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-setup-lint

This skill finds the lint command that each project folder declares and registers it as a `lint-*` entry in `verification.check_commands` of `.ngentiq/config.yml`. The lint gate then becomes a recorded command with an exit code. The skill runs no lint command, writes no tool configuration and writes nothing under `.claude/`.

**Arguments**: $ARGUMENTS

`--dry-run` prints the entries that a real run would register and writes nothing. Without it, the skill edits `.ngentiq/config.yml`.

## Prerequisites

1. `$ARGUMENTS` is empty or holds only `--dry-run`. Otherwise stop and print the block below. Print `Verdict: ERROR (bad arguments)` after the `ERROR:` text.

```
ERROR: {the argument} is not a valid argument. Give no argument or --dry-run.

Usage: /nq-setup-lint [--dry-run]

Examples:
  /nq-setup-lint
  /nq-setup-lint --dry-run
```

2. `.ngentiq/config.yml` exists at the project root. Otherwise stop and print `ERROR: .ngentiq/config.yml does not exist. Run /nq-setup to write one.` Print `Verdict: ERROR (no configuration file)` after the `ERROR:` text.

3. `.ngentiq/config.yml` parses as YAML, and its top level is a mapping. Read the file to check it. When it fails, stop and print `ERROR: .ngentiq/config.yml does not parse as a YAML mapping. Fix the file and run the command again. No file changed.` Print `Verdict: ERROR (unreadable configuration)` after the `ERROR:` text.

## Steps

### Step 1: List the folders

Read `.ngentiq/config.yml` in full. In this skill, `{folder}` is a folder from the list below, relative to the project root.

When `monorepo.subprojects` is a list with at least one entry, each entry's `path` is a folder. Remove a leading `./` and a trailing `/` from the `path`. A `path` that is then `.` names the project root. Leave out an entry without a `path`. A `path` that names no folder in the project stays in the list with the note `no such folder`. Step 2 reads nothing there, so that folder gets no entry.

When `monorepo.subprojects` is missing, is not a list, or is an empty list, the project root is the only folder.

When `monorepo.subprojects` has entries but no entry has a `path`, no folder is left. Go to Step 6 and give the verdict `ERROR (no folder)`.

Done when every folder is listed with its notes, or the run has gone to Step 6 with no folder.

### Step 2: Find the lint command of each folder

Look for a lint command in the files below, in this order. Read each file inside `{folder}`. A missing file has no lint command.

| Source | File | Lint command | Command at the project root | Command in another folder |
|--------|------|--------------|-----------------------------|---------------------------|
| `doc` | `CLAUDE.md` | A command in a section whose heading holds the word "lint" | The command text | none |
| `doc` | `CONTRIBUTING.md` | A command in a section whose heading holds the word "lint" | The command text | none |
| `doc` | `README.md` | A command in a section whose heading holds the word "lint" | The command text | none |
| `npm` | `package.json` | A script in `scripts` named `lint` | `npm run lint` | `npm --prefix {folder} run lint` |
| `make` | `Makefile` | A target named `lint`, which is a line that starts with `lint:` | `make lint` | `make -C {folder} lint` |

Skip every fixing command. A command is a fixing command when its script name or target name holds the word `fix`, or when its command text holds `--fix` or `--write` as a whole argument. The command text of a command from `CLAUDE.md`, `CONTRIBUTING.md` or `README.md` is that command. The command text of an npm script is the script's body in `package.json`, and that of a Makefile target is its recipe lines. The folder path and the `--prefix` option never count, so `npm --prefix packages/api run lint` is not a fixing command. Report each fixing command with the reason `fixes files`.

In a folder other than the project root, a command from `CLAUDE.md`, `CONTRIBUTING.md` or `README.md` has no form that runs in that folder. Report each such command with the reason `no folder form`.

The command that would be registered must be one simple command. That command is the command text of a command from `CLAUDE.md`, `CONTRIBUTING.md` or `README.md`, or the `npm` or `make` command from the table. The body of an npm script and the recipe of a Makefile target serve only the fixing test. Report a command that holds `&&`, `||`, `;`, a pipe (`|`), a substitution (`$(` or a backtick), a single `&` or a line break with the reason `not one simple command`.

A file counts only when it has a lint command that none of these reasons applies to. Take the first such lint command of the earliest file that counts. That command is the folder's lint command. A folder where no file counts has no lint command and gets the note `no lint command`.

Done when every folder has its lint command with its source, or the note `no lint command` or `no such folder`, and every reported command has its reason.

### Step 3: Name the entries

Give each lint command from Step 2 the name `lint-{source}`, where `{source}` is its source from the Step 2 table. Add `-{folder}` to the name when `{folder}` is not the project root, with each `/` in `{folder}` written as `-`.

Compare each name with the names already in `verification.check_commands`. A name that is already there keeps its entry exactly as it is. Mark that lint command `kept`. Mark every other lint command `added`.

Two lint commands of this run can still share a name, such as those of `a/b` and `a-b`. Mark the one whose folder comes first in the Step 1 list `added`. Register no entry for the later one and give its folder the note `name in use`.

Done when every lint command is marked `added` or `kept`, or its folder has the note `name in use`.

### Step 4: Register the entries

With `--dry-run`, write nothing and go to Step 6. When no lint command is marked `added`, make no edit and go to Step 6.

Edit `.ngentiq/config.yml` in place with the Edit tool. Write each entry marked `added` in this shape, with its `name` and its command in double quotes:

```yaml
verification:
  check_commands:
    - name: "lint-npm-packages-api"
      command: "npm --prefix packages/api run lint"
```

Inside a value, write each `"` as `\"` and each `\` as `\\`. Place the entries by the state of the file:

| State of the file | Edit |
|-------------------|------|
| No `verification` key | Add the whole block above at the end of the file. |
| `verification` with no value or `{}` | Replace the empty value with `check_commands:` and the entries, under `verification:`. |
| `verification` without `check_commands` | Add `check_commands:` and the entries under `verification`. |
| `check_commands` with no value or `[]` | Replace the empty value with the entries, one per line under `check_commands:`. |
| `check_commands` with entries | Add the new entries after the last entry, at its indent. |

Change no other key and no other entry.

Done when every entry marked `added` is in the file, or the run has gone to Step 6.

### Step 5: Check the configuration file

Skip this step when Step 4 made no edit. Otherwise run exactly this command with one Bash call:

```
node "${CLAUDE_PLUGIN_ROOT}/dist/cli/validate-data.js" .ngentiq/config.yml
```

The program prints `OK <path>` for a valid file and `INVALID <path>: <where>: <reason>` for each fault in an invalid file. It prints `INVALID <path>: <reason>` for a file that is missing, unreadable or has no schema. In those lines, `<path>` is the file checked, `<where>` is the key or line at fault and `<reason>` says what is wrong with it. The program exits 0 when every file is valid, 1 when a file is invalid and 2 on a usage error.

| What happened | Action |
|---------------|--------|
| Exit 0 with `OK .ngentiq/config.yml` | Go to Step 6. |
| One or more `INVALID` lines | Change nothing more. Go to Step 6 with the verdict `ERROR (invalid configuration)` and print the program's lines. |
| Exit 2, any other result, a denied run, or a program that did not start | Go to Step 6 with the verdict `ERROR (check not run)` and print the output. The entries stay in the file. |

Done when Step 4 made no edit, the program has printed `OK`, or the run has gone to Step 6 with `Verdict: ERROR`.

### Step 6: Print the result

Read `${CLAUDE_SKILL_DIR}/layout.md` in full. Print the result in its layout. Print the verdict line last.

Done when the result is printed in the layout and the verdict line is printed last.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | Every folder from Step 1 has an entry marked `added` or `kept`, and Step 5 printed `OK` or did not need to run. A dry run passes on the entries it would register. |
| `FAIL` | At least one folder from Step 1 has no entry, and no `ERROR` reason holds. The line names those folders, such as `FAIL (packages/web, docs)`. |
| `ERROR` | The run stopped early or the check did not end in `OK`. The reason goes in parentheses: `bad arguments`, `no configuration file`, `unreadable configuration`, `no folder`, `invalid configuration` or `check not run`. An `ERROR` reason outranks a `FAIL`. A failed prerequisite prints this line after its `ERROR:` text. |

## Constraints

- **Declared commands only.** Register only a lint command from Step 2. Read no tool configuration file and invent no command.
- **Existing entries stay.** Keep every entry already in `verification.check_commands` exactly as it is.
- **One file changes.** Edit only `.ngentiq/config.yml`, and only to add entries. Write no tool configuration and nothing under `.claude/`.
- **No lint run.** Run no lint command. `/nq-lint-standards` runs the registered entries.
