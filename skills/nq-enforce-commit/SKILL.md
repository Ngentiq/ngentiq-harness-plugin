---
name: nq-enforce-commit
description: Check a commit message and its changed files against the project's commit conventions.
when_to_use: Load it before a commit or on a request to check a commit, and send the prose style of a commit body to `nq-write-plain`.
argument-hint: "[message] | --last | --range <base>..<head>"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-enforce-commit

This skill checks a commit message and its changed files against the project's commit conventions. It prints a report that ends with a verdict line. It never makes a commit or changes a message or a file.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `message` | A commit message to check, such as `"feat(auth): add a login flow"`. With no argument, the skill checks the staged changes and asks for their message. |
| `--last` | Check the most recent commit and the files it changed. |
| `--range <base>..<head>` | Check every commit in the range except merge commits, and the files that the range changed. |

## Prerequisites

1. The project is a git repository, so `git status` succeeds. Otherwise stop and print `ERROR: The project is not a git repository.` Print `Verdict: ERROR (no git repository)` after the `ERROR:` text.
2. The arguments hold no flag other than `--last` and `--range`, and at most one of a message, `--last` and `--range`. A `--range` value has the form `<base>..<head>`: a base and a head, neither empty, joined by exactly two dots. Otherwise stop and print the block below with `{problem}` set to the flag or value at fault. Print `Verdict: ERROR (bad argument)` after the `ERROR:` text.

```
ERROR: The argument "{problem}" is not a flag of this skill, is not a range of the form <base>..<head>, or joins a second mode.

Usage: /nq-enforce-commit [message] | --last | --range <base>..<head>

Examples:
  /nq-enforce-commit --last
  /nq-enforce-commit --range main..HEAD
```

3. The run has something to check. Either `git diff --cached --name-only` prints a staged path, or the arguments give a message, `--last` or `--range`. Otherwise stop and print the block below. Print `Verdict: ERROR (nothing to check)` after the `ERROR:` text.

```
ERROR: Nothing is staged and no commit message was given.

Usage: /nq-enforce-commit [message] | --last | --range <base>..<head>

Examples:
  /nq-enforce-commit "fix(parser): reject an empty input"
  /nq-enforce-commit --last
  /nq-enforce-commit --range main..HEAD
```

## Steps

### Step 1: Find the commit conventions

Read `CLAUDE.md` and `CONTRIBUTING.md` at the project root when they exist. A section on commit conventions in either file replaces the default message checks. Run `git rev-parse --verify --quiet HEAD`. When it succeeds, run `git log -20 --format=%s` to read the last twenty commit subjects. When it fails, the repository has no commit yet, and the list of recent subjects is empty. A failed `git log` ends the run. Print `ERROR: git log -20 --format=%s failed.` with git's error text, and then `Verdict: ERROR (git command failed)`. Then read `${CLAUDE_SKILL_DIR}/checks.md` in full. Its default format and message checks apply when the project has no section on commit conventions. Its file checks apply to every run. Under the default format, a type or scope that a recent subject uses joins the allowed types and the known scopes. Under the project's section, the allowed types and the known scopes are the ones that section names. A section that names no types leaves the list of allowed types empty. A section that names no scopes leaves the list of known scopes empty. No check runs against an empty list.

Done when the conventions in force are known, from a project section or from the default format, and the allowed types and known scopes are listed or marked empty, or the run has ended with `Verdict: ERROR`.

### Step 2: Get each commit message

Take each message from the mode that the arguments select.

| Mode | Selected by | Source of the message |
|------|-------------|-----------------------|
| Argument | A message argument | The given text |
| Staged | No argument, with staged files | Ask the user for the commit message of the staged changes, and wait for the answer |
| Last commit | `--last` | `git log -1 --format=%B` |
| Range | `--range <base>..<head>` | `git log --no-merges --format=%H%x09%s <base>..<head>` lists the commits, and `git log -1 --format=%B <hash>` gives each message |

In staged mode, the run stops when the user gives no message, and prints `Verdict: ERROR (no message)`. In range mode, the run stops when the range holds no commit other than a merge commit, and prints `Verdict: ERROR (no commit to check)`. A failed git command ends the run. Print `ERROR: {command} failed.`, with `{command}` set to that git command, and git's error text, and then `Verdict: ERROR (git command failed)`.

Done when each message to check is known, or the run has ended with `Verdict: ERROR`.

### Step 3: Check each message

Run every message check of the conventions in force on each message. A failed check from the project's section has the severity `error`. In range mode, run the checks once per commit. Record each result as `pass`, `n/a` or the severity the check failed with.

Done when every message check has a result for every message.

### Step 4: Check the changed files

Run the command in the Files column for the mode to list its files. Run the command in the Sizes column to read their sizes for the large binary check.

| Mode | Files | Sizes |
|------|-------|-------|
| Argument or staged | `git diff --cached --name-only --diff-filter=d` | `git diff --cached --stat --diff-filter=d` |
| Last commit | `git show --name-only --diff-filter=d --format= HEAD` | `git show --stat --diff-filter=d --format= HEAD` |
| Range | `git diff --name-only --diff-filter=d <base>..<head>` | `git diff --stat --diff-filter=d <base>..<head>` |

The `--diff-filter=d` option leaves deleted files out, so removing a file never fails a file check. A failed git command ends the run. Print `ERROR: {command} failed.`, with `{command}` set to that git command, and git's error text, and then `Verdict: ERROR (git command failed)`.

Run every file check in `${CLAUDE_SKILL_DIR}/checks.md` on the listed files. When the list is empty, mark each file check `n/a`.

Done when every file check has a result, with `n/a` for each when the list is empty, or the run has ended with `Verdict: ERROR`.

### Step 5: Print the report

Read `${CLAUDE_SKILL_DIR}/layout.md` in full. Print the report in its layout, with one row per check. In range mode, print the commits table of the layout in place of the commit message and the message checks.

Done when the report is printed in the layout of `layout.md`.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | No check failed with the severity `error` or `critical`. |
| `FAIL` | At least one check failed with the severity `error` or `critical`. The counts go in parentheses, such as `FAIL (1 error, 1 critical)`. A sensitive file is always `critical`. |
| `ERROR` | A prerequisite failed or a git command failed. Steps 1, 2 and 4 end the run with `ERROR (git command failed)` when a git command fails. Step 2 ends the run with `ERROR (no message)` when the user gives no message for the staged changes. Step 2 ends the run with `ERROR (no commit to check)` when the range holds no commit other than a merge commit. The reason goes in parentheses. A failed prerequisite prints this line after its `ERROR:` text. |

## Constraints

- **Read only.** Run no git command that writes, and change no file.
- **Report, never repair.** Report each finding and leave the fix to the user. Rewrite no message and unstage no file.
- **Conventions decide.** The project's section on commit conventions replaces the default message checks only. The file checks of `checks.md` apply to every run. Add no check of your own.
