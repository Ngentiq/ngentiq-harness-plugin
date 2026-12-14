---
name: nq-check-test-coverage
description: Run the project's coverage command and take the verdict from its exit code.
when_to_use: Load it for a request to check test coverage, and send a check that a changed behaviour has a test to nq-review-code.
argument-hint: "[--save]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-check-test-coverage

This skill runs the coverage command that the project names and takes its verdict from the exit code of that command. The skill sets no threshold, estimates no coverage, judges no test and changes no source or test file.

**Arguments**: $ARGUMENTS

With `--save`, the skill also writes the printed report to `tmp/coverage/{YYYYMMDD}-{slug}.md`. By default the report is only printed.

## Prerequisites

1. `$ARGUMENTS` is empty or holds only `--save`. Otherwise stop and print the block below. Print `Verdict: ERROR (bad arguments)` after the `ERROR:` text.

```
ERROR: {the argument} is not a valid argument. Give --save or nothing.

Usage: /nq-check-test-coverage [--save]

Examples:
  /nq-check-test-coverage
  /nq-check-test-coverage --save
```

## Steps

### Step 1: Find the coverage command

Look for a coverage command in the sources below, in this order. Read each source at the project root.

| Source | Coverage command | Name | Command to run |
|--------|------------------|------|----------------|
| `standards/testing.md` | A command in a section whose heading holds the word "coverage" | The command text | The command text |
| `CLAUDE.md` | A command in a section whose heading holds the word "coverage" | The command text | The command text |
| `CONTRIBUTING.md` | A command in a section whose heading holds the word "coverage" | The command text | The command text |
| `README.md` | A command in a section whose heading holds the word "coverage" | The command text | The command text |
| `package.json` | A script in `scripts` whose name holds the word `coverage`, such as `coverage` or `test:coverage` | The script name | `npm run {name}` |
| `Makefile` | A target whose name holds the word `coverage` | The target name | `make {name}` |

A source counts only when it names a coverage command. Take the first coverage command of the earliest source that counts. Run no other coverage command.

When no source counts, print `ERROR: No coverage command found.` and then `Verdict: ERROR (no coverage command)`. Print nothing else.

Done when the coverage command is recorded with its source and name, or the run has stopped with `Verdict: ERROR`.

### Step 2: Run the coverage command

Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-lint-standards/command-status.md` in full. Run the coverage command once, from the project root, by its rules. Record what that file names, and give the coverage command one status from its table.

Done when the coverage command has a status.

### Step 3: Print the report

Read `${CLAUDE_SKILL_DIR}/layout.md` in full. Print the report in its layout.

With `--save`, write the printed report with its verdict line to `tmp/coverage/{YYYYMMDD}-{slug}.md`. In that path, `{YYYYMMDD}` is today's date. `{slug}` is the current branch name that `git rev-parse --abbrev-ref HEAD` prints. Lowercase the slug and replace each character other than a letter, a digit or a hyphen with a hyphen. When that command fails, `{slug}` is `coverage`.

A file from an earlier run with the same date and slug is replaced. Read that file first, and then write over it. When the write fails or is denied, print `The report was not saved.` The verdict does not change.

Print the verdict line last.

Done when the verdict line is printed last, after the report and after the `--save` file or the unsaved line.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | The coverage command has the status `pass`. |
| `FAIL` | The coverage command has the status `fail`. |
| `ERROR` | The run stopped early, or the coverage command has no exit. The reason goes in parentheses: `bad arguments`, `no coverage command`, `run denied`, `timed out` or `could not start`. A failed prerequisite prints this line after its `ERROR:` text. |

## Constraints

- **Exit code decides.** The exit code of the coverage command carries the thresholds that the project's coverage tool enforces, and it alone sets the verdict. Set no threshold, read no coverage number to judge it and never estimate coverage.
- **No judgment of tests.** Raise no finding about a source file or a test. The untested behaviour check of `nq-review-code` judges whether a changed behaviour has a test.
- **No change to the project.** Change no source file and no test file. The only file the skill writes is the `--save` file under `tmp/coverage/`.
- **Command as found.** Run the coverage command as its source gives it. Substitute, extend or add none.
- **One run.** Run the coverage command once and never retry it after a denied run.
- **Project files only.** Apart from the plugin's files that the steps name, read project files such as `package.json` and `Makefile`. Read nothing under `.ngentiq/`.
