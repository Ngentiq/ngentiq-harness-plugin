---
name: nq-review-code
description: Review a change or a set of files against the project's standards and list the findings by severity with a verdict.
when_to_use: Load it for a review of a change or a set of files against the project's standards, and use nq-validate to check a change against the ask.
argument-hint: "[path... | --staged | --branch <ref>] [--save] [--repo <folder>]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-review-code

This skill reviews a change or a set of files against the standards that the project documents. It prints each finding with its severity and ends with a verdict line. It never edits a reviewed file, stages a file or makes a commit.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `path...` | One or more files or folders to review as they are on disk. A folder covers every file under it that git does not ignore. With none of a path, `--staged` and `--branch`, the skill reviews the uncommitted changes, which are the staged, unstaged and untracked files. |
| `--staged` | Review the staged changes only. |
| `--branch <ref>` | Review the changes from `<ref>` to `HEAD`, such as `--branch main`. |
| `--save` | Also write the output to the saved file `tmp/review/{YYYYMMDD}-{N}.md` in the project. |
| `--repo <folder>` | The target repository of the run. With it, read the Target repository section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` and follow it in every step. The default is the install root, which is the folder the session started in. A given path is then relative to the target repository. |

## Prerequisites

1. The arguments hold at most one of a path list, `--staged` and `--branch <ref>`. A token that starts with `--` is a flag. The only flags are the four in the table. A ref follows `--branch`, and a folder follows `--repo`. Otherwise stop and print the block below. Print `Verdict: ERROR (bad arguments)` after the `ERROR:` text.

```
ERROR: {the argument fault, such as "--staged and --branch cannot be combined"}.

Usage: /nq-review-code [path... | --staged | --branch <ref>] [--save] [--repo <folder>]

Examples:
  /nq-review-code
  /nq-review-code src/auth/ src/session.ts
  /nq-review-code --branch main --save
  /nq-review-code --branch main --repo packages/api
```

2. Every given path exists. Otherwise stop and print the block below. Print `Verdict: ERROR (path not found)` after the `ERROR:` text.

```
ERROR: The path {path} does not exist.

Usage: /nq-review-code [path... | --staged | --branch <ref>] [--save] [--repo <folder>]

Examples:
  /nq-review-code src/auth/
```

3. The project is a git repository, or the arguments give a path list. The project is a git repository when `git rev-parse --show-toplevel` succeeds. Otherwise stop and print the block below. Print `Verdict: ERROR (no git repository)` after the `ERROR:` text.

```
ERROR: The project is not a git repository, so the review needs a path list.

Usage: /nq-review-code path...

Examples:
  /nq-review-code src/auth/
```

With `--repo <folder>`, the folder is a git repository in every mode, so `git -C <folder> rev-parse --show-toplevel` succeeds. The path that the command prints is `{repo}`. Otherwise stop and print `ERROR: The folder <folder> is not a git repository.` Print `Verdict: ERROR (no git repository)` after the `ERROR:` text.

4. With `--branch <ref>`, `git rev-parse --verify <ref>` succeeds. Otherwise stop and print the block below. Print `Verdict: ERROR (unknown ref)` after the `ERROR:` text.

```
ERROR: The ref <ref> does not exist.

Usage: /nq-review-code --branch <ref>

Examples:
  /nq-review-code --branch main
```

## Steps

### Step 1: List the files to review

Run the commands in the Files column for the mode that the arguments select. Leave deleted files out of the file list. Leave out each file under `tmp/review/`, `tmp/pr/`, `tmp/lint/` and `tmp/coverage/`, where the skills write their own output.

| Mode | Selected by | Files | Diff |
|------|-------------|-------|------|
| Uncommitted | None of a path, `--staged` and `--branch` | `git diff HEAD --name-only --diff-filter=d` and `git ls-files --others --exclude-standard` | `git diff HEAD` |
| Staged | `--staged` | `git diff --cached --name-only --diff-filter=d` | `git diff --cached` |
| Branch | `--branch <ref>` | `git diff --name-only --diff-filter=d <ref>...HEAD` | `git diff <ref>...HEAD` |
| Paths | A path list | Each given file, and `git ls-files --cached --others --exclude-standard -- <folder>` for each given folder | None |

Outside a git repository, list the files of a given folder that match `<folder>/**/*`. The first three modes are the diff modes. In a diff mode, run the command in the Diff column. An untracked file counts as wholly added. Set aside each binary file and each file that Read cannot open. The output lists each one as not reviewed.

A failed git command ends the run. Print `ERROR: {the command} failed.` with the command's error text, then `Verdict: ERROR (git command failed)`. An empty file list also ends the run, including one that holds only set-aside files. Print `ERROR: No files to review.` and then `Verdict: ERROR (nothing to review)`.

Done when the file list is known, with the diff in a diff mode, or the run has ended with an `ERROR` verdict.

### Step 2: Find the project's standards

Read `CLAUDE.md` at the project root when it exists. Read each standards file that `CLAUDE.md` names, such as a coding, testing, architecture or API standards file. Also read each of `standards/coding.md`, `standards/testing.md`, `standards/architecture.md`, `standards/api.md`, `standards/database.md` and `standards/style_guide.md` that exists. Note each named standards file that does not exist as missing. List each rule in the project's standards, with the file and line of its source.

A project with no rule in `CLAUDE.md` and no standards file documents no standards. For that project, print this line and continue to Step 3:

```
The project documents no standards. The review applies only the general checks.
```

Done when the rules are listed with their sources, or the no-standards line is printed.

### Step 3: Review each file

Read `${CLAUDE_SKILL_DIR}/checks.md` in full. In a diff mode, also read `${CLAUDE_PLUGIN_ROOT}/skills/nq-generate-tests/test-patterns.md` in full, which the untested behaviour rule of `checks.md` needs. Run every check in `checks.md` on each file in the file list. A project rule applies to a file only when it fits the file's kind, such as a testing rule for a test file. In a diff mode, report findings only on the lines that the diff adds or changes. Read the rest of each file for context. In the staged mode, read each file with `git show :{file}`. In the branch mode, read each file with `git show HEAD:{file}`. In the uncommitted and paths modes, read the file on disk. In the paths mode, every line is in scope.

Record each finding with these fields:

- the file and line, with the line number taken from the content that this step reads
- the check that raised it, with the check's severity and category from `checks.md`
- the confidence, by the scale in `checks.md`
- the fault, in one sentence
- for a standards finding, the rule it breaks, with the rule's file and line

Done when every check in `checks.md` has run on every file in the file list.

### Step 4: Merge the findings

Two findings that name the same fault at the same line become one finding with the higher severity. Sort the findings by severity in the order `critical`, `error`, `warning`, `info`. Within a severity, sort by file path and then by line.

Done when the findings are sorted and no two name the same fault at the same line.

### Step 5: Print the output

Read `${CLAUDE_SKILL_DIR}/layout.md` in full. Print the output in its layout, with the verdict line last.

With `--save`, write the full output to the saved file before you print the verdict line. The saved file holds the verdict line too. The saved file is `tmp/review/{YYYYMMDD}-{N}.md`, where `{YYYYMMDD}` is today's date. `{N}` is the lowest number from 1 up whose saved file a file listing does not find. A failed write prints `ERROR: The output could not be written to {saved file}.` before the verdict line. The verdict is then `ERROR (save failed)`.

Done when the output is printed in the layout of `layout.md`, with the saved file written or its failure printed under `--save`.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | No finding has the severity `critical` or `error`. |
| `FAIL` | At least one finding has the severity `critical` or `error`. The counts go in parentheses, such as `FAIL (2 critical, 1 error)`. |
| `ERROR` | The cause is a failed prerequisite, a failed git command, an empty file list or a failed save. The reason goes in parentheses. A failed prerequisite prints this line after its `ERROR:` text. Step 1 and Step 5 print this line after their own `ERROR:` text. |

## Constraints

- **Read only.** Edit no reviewed file and stage no file. Run no git command that writes. The saved file under `tmp/review/` is the one file the skill writes.
- **Report every finding.** Report uncertain and low-severity findings too. The user filters them.
- **Report, never repair.** State the fault and the rule it breaks. Write no replacement code and propose no redesign.
- **Standards decide.** A project rule that contradicts a general check replaces that check. Add no check that `checks.md` and the project's standards do not hold.
- **Plain output.** No line in the saved file names the skill or the tool that wrote it.
