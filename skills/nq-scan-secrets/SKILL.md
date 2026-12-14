---
name: nq-scan-secrets
description: Scan the staged changes, given paths or a commit range for secrets and report a verdict from the scanner's exit code.
when_to_use: Load it when staged changes, files or a range of commits need a check for keys, tokens or passwords before a commit or a pull request, and send a review of code against the project's standards to nq-review-code.
argument-hint: "[--staged | [--paths] <file|dir> ... | --range <base-id>..<head-id>] [--json] [--repo <folder>]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-scan-secrets

This skill runs the secret scanner once over the staged changes, over given paths or over a commit range. It prints the scanner's output unchanged and ends with a verdict taken from the exit code. The skill changes no file, adds no finding of its own and never shows the value behind a masked finding.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `--staged` | Scans the lines that the staged changes add. This mode is the default when no mode is given. |
| `--paths <file\|dir> ...` | Scans the given files, and the files under the given folders. A path given without `--paths` selects the same mode. |
| `--range <base-id>..<head-id>` | Scans the lines that each commit reachable from the head commit and not from the base commit adds. Both ids are full commit ids. This mode takes no path and no `--staged`. |
| `--json` | Prints the scanner's report as JSON in place of text. It combines with any mode. |
| `--repo <folder>` | The target repository `{repo}` of the run, as the Target repository section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` defines it. The scanner then runs in `{repo}`, and a given path is relative to it. The default is the install root, which is the folder the session started in. It combines with any mode and is no scanner argument. |

## Prerequisites

1. With `--repo <folder>`, the folder is a git repository, so `git -C <folder> rev-parse --show-toplevel` succeeds. The path that the command prints is `{repo}`. Otherwise stop and print the block below. Print `Verdict: ERROR (no git repository)` after the `ERROR:` text.

```
ERROR: The folder <folder> is not a git repository.

Usage: /nq-scan-secrets [--staged | [--paths] <file|dir> ... | --range <base-id>..<head-id>] [--json] [--repo <folder>]

Examples:
  /nq-scan-secrets --staged --repo services/billing
  /nq-scan-secrets src/config/ --repo packages/api
```

## Steps

### Step 1: Build the scanner arguments

Take `--repo <folder>` out of `$ARGUMENTS`. Build the arguments from the rest of `$ARGUMENTS` by the first row that applies.

| `$ARGUMENTS` holds | Scanner arguments | Mode |
|--------------------|-------------------|------|
| `--range` | `$ARGUMENTS` as given | range |
| `--staged` | `$ARGUMENTS` as given | staged |
| `--paths`, or a word without a leading `-` | `$ARGUMENTS` with `--paths` placed first when it is missing | paths |
| nothing else | `--staged`, followed by `$ARGUMENTS` | staged |

Put each path in double quotes. Check no scanner argument yourself. The scanner rejects a bad combination with exit 2.

Done when the scanner arguments hold `--staged`, `--paths` or `--range`, and the mode is recorded.

### Step 2: Run the scanner

Run this command once from the project root, with the arguments from Step 1 in place of `<arguments>`.

```bash
node "${CLAUDE_PLUGIN_ROOT}/dist/cli/secret-scan.js" <arguments>
```

Run it with one Bash call, exactly as written, with the path in double quotes. Add no flag, wrapper, pipe or `cd`. One form is the exception. In a run with a target repository, run the command in `{repo}`, in this form and no other, with no parentheses and with `{repo}` written as a full path:

```bash
cd {repo} && node "${CLAUDE_PLUGIN_ROOT}/dist/cli/secret-scan.js" <arguments>
```

Record the standard output, the standard error and the exit code. The Bash tool reports an exit code other than 0 as a line `Exit code {n}` in its result. A call that returns with no such line exited 0, and that is a reading of the exit code. The scanner's summary line never stands in for it.

Done when the command has exited and its output and exit code are recorded, or the run was denied.

### Step 3: Print the output and the verdict

Print the standard output and the standard error unchanged. Read `${CLAUDE_SKILL_DIR}/output.md` for the forms of the scanner's lines, the detector names and what the scanner skips. Use that file to read the summary line, and never to add or dismiss a finding.

Take the verdict from the exit code and the summary line by the table under Verdict. Print the verdict line last.

Done when the scanner's output is printed unchanged and the verdict line is the last line printed.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | The scanner exited 0, and its summary counts at least one scanned file. |
| `FAIL` | The scanner exited 1 and printed its summary line. |
| `ERROR` | The scan gave no verdict. The reason goes in parentheses, as listed below. |

| What happened | Verdict line |
|---------------|--------------|
| Exit 0 in staged mode with `0 file(s) scanned` | `Verdict: ERROR (0 file(s) scanned)` |
| Exit 0 in paths mode with `0 file(s) scanned` | `Verdict: ERROR (0 file(s) scanned)` |
| Exit 0 in range mode with `0 commit(s)` | `Verdict: ERROR (empty range)` |
| Exit 0 in range mode with commits and `0 file(s) scanned` | `Verdict: ERROR (0 file(s) scanned)` |
| Exit 0 with no summary line | `Verdict: ERROR (no summary line)` |
| Exit 2 | `Verdict: ERROR (scanner error)` |
| Exit 1 with no summary line | `Verdict: ERROR (scanner did not run)` |
| Any other exit code | `Verdict: ERROR (exit {code})` |
| The user or the permission system denied the run | `Verdict: ERROR (run denied)` |
| The folder after `--repo` is not a git repository | `Verdict: ERROR (no git repository)` |

In staged mode, `0 file(s) scanned` means that nothing was staged or that the scanner skipped every staged file.

With `--json`, the counts are `counts.scanned` and `counts.commits` in place of the summary line, and a report with no `counts` object counts as no summary line.

## Constraints

- **The exit code decides.** Take the verdict from the exit code, with only the zero-count and missing-summary rows above as exceptions. Soften no exit code and add no finding that the scanner did not print.
- **Masked values stay masked.** Print each masked value only as the scanner printed it. Never print, rebuild or complete the value behind it, and read no scanned file to find it.
- **One run.** Run the scanner once and never retry it after a denied run.
- **Nothing else runs.** Read no configuration file, start no other skill and change no file. The one other command is the `git rev-parse` of Prerequisite 1, which runs only with `--repo`.
