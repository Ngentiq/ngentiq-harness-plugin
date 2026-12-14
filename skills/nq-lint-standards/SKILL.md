---
name: nq-lint-standards
description: Run the lint commands that the project already has and report a verdict from their exit codes.
when_to_use: Load it for a request to run the linters or for a lint verdict on a change, and send a review of code against the project's standards to nq-review-code.
argument-hint: "[<command name> ...] [<folder>] [--save]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-lint-standards

This skill finds the lint commands that the project names, runs each command once and prints a verdict from the exit codes alone. With `--save`, it also writes the printed result to `tmp/lint/`. The skill fixes nothing, runs no fixing command and changes no project file. A fixing command is a command that changes files.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `<command name>` | Runs only the lint command with that name. Several names may be given. By default every lint command runs. |
| `<folder>` | Runs the lint commands of one folder in a project with several packages. By default the commands of the project root run. |
| `--save` | Also writes the printed result to `tmp/lint/lint-{YYYY-MM-DD}.md`. By default the result is only printed. |

An argument that names a folder in the project is the folder. Any other argument without a leading `--` is a command name.

## Prerequisites

1. `$ARGUMENTS` names at most one folder and holds no flag other than `--save`. Otherwise stop and print the block below. Print `Verdict: ERROR (bad arguments)` after the `ERROR:` text.

```
ERROR: {the argument} is not a valid argument. Give at most one folder and no flag other than --save.

Usage: /nq-lint-standards [<command name> ...] [<folder>] [--save]

Examples:
  /nq-lint-standards
  /nq-lint-standards lint:css
  /nq-lint-standards packages/api --save
```

## Steps

### Step 1: Find the lint commands

Look for lint commands in the sources below, in this order. In this skill, `{folder}` is the folder from `$ARGUMENTS`. With a folder, read each source inside `{folder}`. Without one, read each source at the project root. Read `.ngentiq/config.yml` only without a folder, because its entries run from the project root.

| Source | Lint command | Name | Command to run |
|--------|--------------|------|----------------|
| `.ngentiq/config.yml` | An entry in `verification.check_commands` whose `name` starts with `lint-` | The entry's `name` | The entry's `command` |
| `CLAUDE.md` | A command in a section whose heading holds the word "lint" | The command text | The command text |
| `CONTRIBUTING.md` | A command in a section whose heading holds the word "lint" | The command text | The command text |
| `README.md` | A command in a section whose heading holds the word "lint" | The command text | The command text |
| `package.json` | A script in `scripts` named `lint`, or a script whose name starts with `lint:` or `lint-` | The script name | `npm run {name}` |
| `Makefile` | A target named `lint`, or a target whose name starts with `lint-` | The target name | `make {name}` |

Skip every fixing command. An entry of `.ngentiq/config.yml`, a script or a target is a fixing command when its name holds the word `fix`, or when its command text holds the flag `--fix` or `--write` as a whole argument. The command text of an entry is its `command`, that of a script is its body in `package.json`, and that of a target is its recipe lines. A command from `CLAUDE.md`, `CONTRIBUTING.md` or `README.md` is a fixing command when it holds `--fix` or `--write` as a whole argument. The folder path and the `--prefix` option never count, so `npm --prefix packages/api run lint` is not a fixing command. List each fixing command as skipped with the reason `fixes files`.

With a folder, Step 3 runs each command against `{folder}` in the form its tool takes, such as `npm --prefix {folder} run {name}` or `make -C {folder} {name}`. A command from `CLAUDE.md`, `CONTRIBUTING.md` or `README.md` has no such form. With a folder, list each such command as skipped with the reason `no folder form`.

A command from `CLAUDE.md`, `CONTRIBUTING.md` or `README.md` must be one simple command. List a command that holds `&&`, `||`, `;`, a pipe (`|`) or a substitution (`$(` or a backtick) as skipped with the reason `not one simple command`.

A source counts only when at least one of its lint commands is skipped neither as `fixes files`, nor as `no folder form`, nor as `not one simple command`. Take the commands of the earliest source that counts. List the commands of each later source as skipped with the reason `later source`, and run none of them.

When no source counts, print `ERROR: No lint command found. Run /nq-setup-lint to register one.` and then `Verdict: ERROR (no lint command)`. Print nothing else.

Done when the lint commands and the skipped commands are listed with their source, or the run has stopped with `Verdict: ERROR`.

### Step 2: Narrow the commands to the named ones

Without a command name in `$ARGUMENTS`, keep every lint command from Step 1. With command names, keep each lint command whose name matches a command name. List every other lint command as skipped with the reason `not named`.

A command name may match no lint command from Step 1, or match only commands that Step 1 skipped. In either case, print `ERROR: No lint command is named {command name}.` and the names of the lint commands from Step 1. For a skipped match, also print `{command name} is in {source}, skipped as {reason}.` Then print `Verdict: ERROR (unknown command)`.

Done when the commands to run are listed, or the run has stopped with `Verdict: ERROR`.

### Step 3: Run each command

Read `${CLAUDE_SKILL_DIR}/command-status.md` in full. Run each command once, in the order of its source, from the project root, by its rules. Record for each command what that file names, and give each command one status from its table. Run every command whatever the status of an earlier one.

Done when every command has a status.

### Step 4: Print the result

Read `${CLAUDE_SKILL_DIR}/layout.md` in full. Print the result in its layout.

With `--save`, write the printed result with its verdict line to `tmp/lint/lint-{YYYY-MM-DD}.md`, where `{YYYY-MM-DD}` is today's date. A file from an earlier run on the same day is replaced. Read that file first, and then write over it. When the write fails or is denied, print `The result was not saved.` The verdict does not change.

Print the verdict line last.

Done when the verdict line is printed last, after the result and after the `--save` file or the unsaved line.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | At least one command ran with exit 0. Every command that Step 2 kept has the status `pass`. |
| `FAIL` | At least one command has the status `fail`. The line names the failing commands, such as `FAIL (lint:css)`. A command with another status does not change a `FAIL`. |
| `ERROR` | No command has the status `fail`, and the run stopped early or left a command without an exit. The reason goes in parentheses: `bad arguments`, `no lint command`, `unknown command`, `run denied`, `timed out` or `could not start`. Several reasons are joined by commas, such as `ERROR (run denied, timed out)`. A failed prerequisite prints this line after its `ERROR:` text. |

## Constraints

- **Exit codes decide.** Take the verdict from the exit codes alone. Read no source file to judge it, add no finding that a command did not print and soften no exit code.
- **No change to the project.** Change no project file and run no fixing command. The only file the skill writes is the `--save` file under `tmp/lint/`.
- **Commands as found.** Run each command as its source gives it. Substitute, extend or add none. The folder forms of Step 1 are the one exception.
- **One run per command.** Run each command once and never retry a command after a denied run.
