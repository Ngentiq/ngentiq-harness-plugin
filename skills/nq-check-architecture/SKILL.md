---
name: nq-check-architecture
description: Check a change or a set of files against the project's architecture rules and for new cycles of imports, and list the findings by severity with a verdict.
when_to_use: Load it to check a change or a set of files for broken layer boundaries, import directions, module ownership or new cycles of imports, and use nq-review-code for a review against all of the project's standards.
argument-hint: "[path... | --staged | --branch <ref>]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-check-architecture

This skill checks a change or a set of files against the architecture rules that the project documents and for new cycles. A cycle is a chain of imports that returns to its first file. The skill prints each finding with its severity and ends with a verdict line. It never edits a file, stages a file or makes a commit.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `path...` | One or more files or folders to check as they are on disk. A folder covers every file under it that git does not ignore. With none of a path, `--staged` and `--branch`, the skill checks the uncommitted changes, which are the staged, unstaged and untracked files. |
| `--staged` | Check the staged changes only. |
| `--branch <ref>` | Check the changes from `<ref>` to `HEAD`, such as `--branch main`. |

## Prerequisites

1. The arguments hold at most one of a path list, `--staged` and `--branch <ref>`. A token that starts with `--` is a flag. The only flags are the two in the table. A ref follows `--branch`. Otherwise stop and print the block below. Print `Verdict: ERROR (bad arguments)` after the `ERROR:` text.

```
ERROR: {the argument fault, such as "--staged and --branch cannot be combined"}.

Usage: /nq-check-architecture [path... | --staged | --branch <ref>]

Examples:
  /nq-check-architecture
  /nq-check-architecture src/billing/ src/api/routes.ts
  /nq-check-architecture --branch main
```

2. Every given path exists. Otherwise stop and print the block below. Print `Verdict: ERROR (path not found)` after the `ERROR:` text.

```
ERROR: The path {path} does not exist.

Usage: /nq-check-architecture [path... | --staged | --branch <ref>]

Examples:
  /nq-check-architecture src/billing/
```

3. The project is a git repository, or the arguments give a path list. The project is a git repository when `git rev-parse --show-toplevel` succeeds. Otherwise stop and print the block below. Print `Verdict: ERROR (no git repository)` after the `ERROR:` text.

```
ERROR: The project is not a git repository, so the check needs a path list.

Usage: /nq-check-architecture path...

Examples:
  /nq-check-architecture src/billing/
```

4. With `--branch <ref>`, `git rev-parse --verify <ref>` succeeds. Otherwise stop and print the block below. Print `Verdict: ERROR (unknown ref)` after the `ERROR:` text.

```
ERROR: The ref <ref> does not exist.

Usage: /nq-check-architecture --branch <ref>

Examples:
  /nq-check-architecture --branch main
```

## Steps

### Step 1: List the files to check

Run the commands in the Files column for the mode that the arguments select. Leave deleted files out of the file list.

| Mode | Selected by | Files | Diff |
|------|-------------|-------|------|
| Uncommitted | None of a path, `--staged` and `--branch` | `git diff HEAD --name-only --diff-filter=d` and `git ls-files --others --exclude-standard` | `git diff HEAD` |
| Staged | `--staged` | `git diff --cached --name-only --diff-filter=d` | `git diff --cached` |
| Branch | `--branch <ref>` | `git diff --name-only --diff-filter=d <ref>...HEAD` | `git diff <ref>...HEAD` |
| Paths | A path list | Each given file, and `git ls-files --cached --others --exclude-standard -- <folder>` for each given folder | None |

Outside a git repository, list the files of a given folder that match `<folder>/**/*`. The first three modes are the diff modes. In a diff mode, run the command in the Diff column. An untracked file counts as wholly added.

Leave out each file of a kind that holds no import, such as Markdown, JSON or an image. Set aside each file that Read cannot open. Set aside each source file in a language whose import lines the skill cannot read. The output lists each set-aside file as not checked, with its reason.

A failed git command ends the run. Print `ERROR: {the command} failed.` with the command's error text, then `Verdict: ERROR (git command failed)`. An empty file list also ends the run, including one that holds only set-aside files. Print `ERROR: No source files to check.` and then `Verdict: ERROR (nothing to check)`.

Done when the file list is known, with the diff in a diff mode, or the run has ended with an `ERROR` verdict.

### Step 2: Find the project's architecture rules

Read `CLAUDE.md` at the project root when it exists. Read each architecture or standards file that `CLAUDE.md` names. Also read `standards/architecture.md` when it exists. Note each named file that does not exist as missing. List each architecture rule with the file and line of its source. An architecture rule sets a layer boundary, an import direction or the ownership of a module. List each exception that a rule accepts with the rule.

A project with no architecture rule in `CLAUDE.md`, in the named files and in `standards/architecture.md` documents no architecture rule. For that project, print this line and continue to Step 3:

```
The project documents no architecture rule. The check runs only the graph checks.
```

Done when the architecture rules are listed with their sources, or the no-rule line is printed.

### Step 3: Build the import graph

Read `${CLAUDE_SKILL_DIR}/checks.md` in full. Search each file in the file list for its import lines, in the import forms of `checks.md`. In the staged mode, read each file with `git show :{file}`. In the branch mode, read each file with `git show HEAD:{file}`. In the uncommitted and paths modes, read the file on disk. Read each target file the same way. Resolve each import to a project file or to an outside package:

- Resolve a relative import from the folder of the importing file.
- Resolve an alias by the project's own configuration, such as the path map in a TypeScript config file.
- An import that matches no project file is an outside package.
- An import whose target the code builds at run time is unresolved.

Each project file is a node of the graph. Each import that resolves to a project file is an edge from the importing file to the target, with the file and line of the import. Read the import lines of each target file too. Stop when no new project file is reached. In a diff mode, mark each edge whose import line the diff adds or changes.

Done when every file that the graph reaches has its import lines read and resolved.

### Step 4: Check each import against the rules

Map each file in the graph to its layer and its module by the paths that the architecture rules name. Run every rule check in `checks.md` on each import of each file in the file list. In a diff mode, report findings only on the import lines that the diff adds or changes. In the paths mode, every import line is in scope. With no architecture rule, this step records no finding.

Record each finding with these fields:

- the file and line, with the line number taken from the content that Step 3 reads
- the check that raised it, with the check's severity and category from `checks.md`
- the confidence, by the scale in `checks.md`
- the fault, in one sentence
- the import line
- each rule it breaks, with the rule's file and line

Done when every rule check in `checks.md` has run on every import in scope.

### Step 5: Run the graph checks

Run every graph check in `checks.md`. Record each finding with the fields of Step 4. A graph check finding has no broken rule, and an unmapped file finding has no import line.

Find each cycle in the graph that passes through a file in the file list. Record each cycle once, with the file and line of each import in its chain. Start the chain at the file in the file list that sorts first by path.

In a diff mode, a cycle is new when the diff adds or changes at least one import line in its chain. A cycle with no added or changed import line in its chain existed before the change. In the paths mode, the skill has no base to compare with, so it counts every cycle as new. Record each cycle as a finding of the new cycle check or the existing cycle check in `checks.md`, at the first import line of its chain.

In a diff mode, run the new dependency check on each added or changed import that Step 4 found to break no rule. Run the unmapped file check on each file in the file list when the project documents architecture rules.

Done when every graph check in `checks.md` has run, and every cycle through a file in the file list is recorded as new or existing.

### Step 6: Merge the findings

An import line that breaks several rules gets one finding. That finding lists every rule the import line breaks and takes the highest severity among them. Its check is the first broken check in the table order of `checks.md`. Sort the findings by severity in the order `error`, `warning`, `info`. Within a severity, sort by file path and then by line.

Done when the findings are sorted and no import line has two rule findings.

### Step 7: Print the output

Read `${CLAUDE_SKILL_DIR}/layout.md` in full. Print the output in its layout, with the verdict line last.

Done when the output is printed in the layout of `layout.md`.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | No finding has the severity `error`. A `warning` or `info` finding, such as a new dependency or an unmapped file finding, never fails the check. |
| `FAIL` | At least one finding has the severity `error`. An import that breaks a required architecture rule raises an `error` finding. A new cycle raises an `error` finding too. The count goes in parentheses, such as `FAIL (2 error)`. |
| `ERROR` | The cause is a failed prerequisite, a failed git command or an empty file list. The reason goes in parentheses: `bad arguments`, `path not found`, `no git repository`, `unknown ref`, `git command failed` or `nothing to check`. A failed prerequisite prints this line after its `ERROR:` text. Step 1 prints this line after its own `ERROR:` text. |

## Constraints

- **Read only.** Edit no file, write no file and stage no file. Run no git command that writes.
- **Own graph.** Build the import graph from the import lines with reads and text searches. Run no outside graph tool.
- **Report every finding.** Report uncertain and low-severity findings too. The user filters them.
- **Report, never repair.** State the fault and the rule it breaks. Write no replacement code and propose no restructuring.
- **Rules decide.** Check imports only against the architecture rules that the project documents. An exception that a rule accepts raises no finding.
