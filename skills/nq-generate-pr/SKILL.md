---
name: nq-generate-pr
description: Write the title and body of a pull request for the current branch from its commits and its diff against a base branch, after a secret scan of those commits.
when_to_use: A branch needs the title and body of its pull request, while commit message checks belong to `nq-enforce-commit` and release notes belong to `/nq-generate-changelog`, which only the user starts.
argument-hint: "[--base <branch>] [--prd <path>] [--plan <path>] [--run <run folder>] [--repo <folder>]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-generate-pr

This skill reads the commits and the diff of the current branch against a base branch and writes the text of a pull request from them. A secret scan of the commits runs first. A finding in the scan stops the run, and no text is written. With `--run`, the text quotes the commands and the exit codes that a run of `nq-work` recorded. The skill works only on the local repository, so it opens no pull request, pushes nothing and fetches nothing.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `--base <branch>` | The branch that the pull request targets. The default is the repository's default branch, which Prerequisite 5 finds |
| `--prd <path>` | A PRD whose path the Summary section names. The default is no PRD |
| `--plan <path>` | A feature plan whose path the Summary section names. The default is no plan |
| `--run <run folder>` | A run folder of `nq-work`, as the Run folder section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` defines it. The Evidence section quotes its `report.md`. The default is no run |
| `--repo <folder>` | The target repository of the run. With it, read the Target repository section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` and follow it in every step. The default is the install root, which is the folder the session started in |

## Prerequisites

1. The current directory is inside a git repository. Run `git rev-parse --show-toplevel`. The path that the command prints is the repository root `{root}`. When the command fails, stop and print `ERROR: The current directory is not inside a git repository.` and then `Verdict: ERROR (not a git repository)`. With `--repo <folder>`, run `git -C <folder> rev-parse --show-toplevel` in its place. `{root}` is then the target repository `{repo}`, every git command below is written `git -C {root} ...`, and a path given with `--prd` or `--plan` is relative to `{root}`. When that command fails, stop and print `ERROR: The folder <folder> is not a git repository.` and then `Verdict: ERROR (not a git repository)`.
2. A branch is checked out. Run `git branch --show-current`. The name that the command prints is the branch `{branch}`. When the output is empty, HEAD is detached. Stop and print `ERROR: HEAD is detached. Check out a branch first.` and then `Verdict: ERROR (detached HEAD)`.
3. The argument holds only the flags in the Arguments table, each at most once and each with its value. Otherwise stop, print the block below with `{problem}` set to the flag or word at fault, and then print `Verdict: ERROR (bad argument)`.

```
ERROR: The argument "{problem}" is not a flag of this skill or has no value.

Usage: /nq-generate-pr [--base <branch>] [--prd <path>] [--plan <path>] [--run <run folder>] [--repo <folder>]

Examples:
  /nq-generate-pr
  /nq-generate-pr --base develop
  /nq-generate-pr --base main --prd docs/prd/003-login/login.md --plan plans/P-003-login/plan.md
  /nq-generate-pr --run tmp/nq-work/20261208-billing-csv-export
```

4. Each path given with `--prd` or `--plan` names a file, and the folder given with `--run` holds a file `report.md`. A path is relative to the current directory. A run folder lies under the install root, so the folder given with `--run` is relative to the install root, with `--repo` too. Check each path, and `report.md` in the run folder, with `Read`. When a read fails, stop, print the block below with `{path}` set to that path, and then print `Verdict: ERROR (missing file)`.

```
ERROR: The file "{path}" does not exist.

Usage: /nq-generate-pr [--base <branch>] [--prd <path>] [--plan <path>] [--run <run folder>] [--repo <folder>]

Examples:
  /nq-generate-pr
  /nq-generate-pr --base develop
  /nq-generate-pr --base main --prd docs/prd/003-login/login.md --plan plans/P-003-login/plan.md
  /nq-generate-pr --run tmp/nq-work/20261208-billing-csv-export
```

5. The base `{base}` names a commit. With `--base`, `{base}` is its value. Without it, `{base}` is the first match in the table below. When no row matches, stop, print the block below, and then print `Verdict: ERROR (no base branch)`.

```
ERROR: The repository has no default branch. Name the base with --base.

Usage: /nq-generate-pr [--base <branch>] [--prd <path>] [--plan <path>] [--run <run folder>] [--repo <folder>]

Examples:
  /nq-generate-pr --base main
  /nq-generate-pr --base develop
```

| Check | `{base}` when the check succeeds |
|-------|----------------------------------|
| The key `project.default_branch` of `{root}/.ngentiq/config.yml` holds a branch name `{default branch}`, and `git rev-parse --verify --quiet {default branch}^{commit}` prints an id | `{default branch}` |
| `git rev-parse --abbrev-ref origin/HEAD` exits 0 and prints a name, such as `origin/main` | Set by the paragraph below this table |
| `git rev-parse --verify --quiet refs/heads/main` prints an id | `main` |
| `git rev-parse --verify --quiet refs/heads/master` prints an id | `master` |

A missing file or key leaves the first row unmatched. For the `origin/HEAD` row, `{remote name}` is the printed name without its leading `origin/`. Run `git rev-parse --verify --quiet refs/heads/{remote name}`. When it prints an id, `{base}` is `{remote name}`. Otherwise `{base}` is the printed name with its `origin/` prefix.

Then run `git rev-parse --verify --quiet {base}^{commit}`. The `^{commit}` suffix is literal git syntax and no placeholder. When the command fails, stop, print the block below, and then print `Verdict: ERROR (unknown base)`.

```
ERROR: The base "{base}" names no commit in this repository.

Usage: /nq-generate-pr [--base <branch>] [--prd <path>] [--plan <path>] [--run <run folder>] [--repo <folder>]

Examples:
  /nq-generate-pr
  /nq-generate-pr --base develop
  /nq-generate-pr --base main --prd docs/prd/003-login/login.md --plan plans/P-003-login/plan.md
  /nq-generate-pr --run tmp/nq-work/20261208-billing-csv-export
```

6. The branch has at least one commit that the base lacks. Run `git rev-list --count {base}..HEAD`. When the command prints `0`, stop and print `ERROR: The branch {branch} has no commits ahead of {base}.` and then `Verdict: ERROR (no commits ahead)`.

## Steps

### Step 1: Resolve the commit ids and check the run

Run `git merge-base {base} HEAD`. The full commit id that the command prints is the base id `{base-id}`. When the command fails, the branch and the base share no history. Stop and print `ERROR: The branch {branch} and the base {base} share no commit.` and then `Verdict: ERROR (no merge base)`.

Run `git rev-parse HEAD`. The full commit id that the command prints is the head id `{head-id}`.

With `--run`, check the run against the head. `{report}` is the file `report.md` in the run folder. Its `Commits:` line has the form `Commits: {base-id}..{head-id}`, as `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/layout.md` sets it. The id after `..` on that line is the run head `{run-head}`. When the report has no such line, stop and print `ERROR: The report {report} has no Commits: line with a head commit.` and then `Verdict: ERROR (bad run report)`. Take the first row below that matches.

| Check | Result |
|-------|--------|
| `{run-head}` is `{head-id}`, or a short form of it | The run matches the head |
| `git diff --name-only {run-head} {head-id} -- . ':(exclude)plans' ':(exclude)docs/prd'` exits 0 and prints no path | The run matches the head. The commits after the run changed only plan folders and PRD folders, as the commit that `nq-build` makes for the status of the PRD does |
| That command prints a path, or fails | The run does not match the head |

When the run does not match the head, stop and print the block below, and then print `Verdict: ERROR (run head differs)`.

```
ERROR: The run in {run folder} ended at the commit {run-head}, and the branch {branch} is at {head-id}.
Run nq-work again and name its run folder, or leave out --run.
```

Done when `{base-id}` and `{head-id}` are set and any run matches the head, or when the run has stopped.

### Step 2: Scan the commits of the range for secrets

Run `node "${CLAUDE_PLUGIN_ROOT}/dist/cli/secret-scan.js" --range {base-id}..{head-id}`. Add no flag, wrapper, pipe or `cd`. One form is the exception. In a run with a target repository, run the command in `{root}`, in this form and no other: `cd {root} && node "${CLAUDE_PLUGIN_ROOT}/dist/cli/secret-scan.js" --range {base-id}..{head-id}`, with no parentheses and with `{root}` written as a full path. Apply the first row below that matches the result.

| Result | Action |
|--------|--------|
| Claude Code denies the run | Run nothing in its place. Print `ERROR: The secret scan run was denied, so no text was written.` and then `Verdict: ERROR (run denied)` |
| Exit code 0, and the count of commits in the summary line is exactly 0, as in `0 commit(s)` | Print the scanner's output unchanged. Write no text, and print `ERROR: The secret scan found no commit in the range, so no text was written.` and then `Verdict: ERROR (empty range)` |
| Exit code 0 | Go on to Step 3 |
| Exit code 1, and the last line of the output starts with `Secret scan (range` | Print the scanner's output unchanged. Write no text, and print `A flagged line that holds no secret is cleared when a new commit adds nq-secret-ok to it. A line in a file that cannot hold a comment, such as JSON, is cleared when a new commit adds an entry under secret_scan.allow in .ngentiq/config.yml that names the file and the exact line. The owner reviews each entry.` and then `Verdict: FAIL` |
| Exit code 1 without that last line, exit code 2, or any other exit code | Print the scanner's error output unchanged. Write no text, and print `ERROR: The secret scan failed, so no text was written.` and then `Verdict: ERROR (scan failed)` |

Done when the scan has exited 0, or when the run has stopped with its verdict.

### Step 3: Read the commits, the diff, the evidence and the glossary

Run each command below and record its output.

| Command | What it gives |
|---------|---------------|
| `git log --format="@@ %h %s%n%b" {base}..HEAD` | The short hash, subject and body of each commit. Each commit starts with a line of `@@`, and its body runs up to the next `@@` line |
| `git diff --stat {base}...HEAD` | Each changed file and the lines added and removed in it |
| `git diff {base}...HEAD` | The full change since the branch left the base |

For a full diff that comes back cut short, run `git diff {base}...HEAD -- {file}` with `{file}` set to each missing file of the stat output. Each diff starts at the merge base and never reads the working tree.

A test file is a changed file in a folder named `test`, `tests`, `spec` or `__tests__`. A file with `.test.`, `.spec.` or `_test.` in its name is a test file too.

With `--run`, the evidence is in `{report}`, which Prerequisite 4 read. Record its `Commits:` line, its Deciding commands table and the Verdict cells of the Validation row and the Review row in its Validation and review table, each word for word. Read no other file of the run folder.

Without `--run`, record each test file and what the diff adds, changes or removes in it. Read the key `project.test_command` of `{root}/.ngentiq/config.yml`. A set key is the first test command. Then read each of `{root}/README.md`, `{root}/CONTRIBUTING.md` and `{root}/package.json` that exists. Record each further test command that one of them documents. In `package.json`, a test command is `npm run {name}` for each `scripts` entry whose name `{name}` starts with `test`. A file that does not exist adds no command.

Read `{root}/GLOSSARY.md` when it exists. Record each term that it defines and each word that it lists to avoid for that term. A missing file records no term and changes nothing.

Done when the commits, the stat output, the full diff and the glossary terms are recorded, with the evidence of the run or the test files and the documented test commands.

### Step 4: Build the title line

A conventional subject has the form `{type}({scope})!: {description}`, where `{type}` is a lowercase word. The `({scope})` part and the `!` are optional. A merge subject starts with `Merge ` or with `merge:`, and takes no part in this check or in the count of types.

The commits share the convention when every subject other than a merge subject is conventional. A range of merge subjects alone does not share it. Build the title from the first matching row below.

| Commits | Title line |
|---------|------------|
| Share the convention | `{type}({scope})!: {description}`. `{type}` is `feat` when any counted commit has the type `feat`. Otherwise it is the type of most counted commits, and a tie goes to the newest of the tied commits. `({scope})` is present only when every commit carries the same scope. `!` is present only when a commit carries `!` or a body line starting with `BREAKING CHANGE:`. `{description}` states what the branch does, in lowercase, in the imperative and with no closing period |
| Do not share the convention | One sentence in the imperative, with a capital first letter and no closing period, that states what the branch does |

A counted commit changes a file outside the plan folders and the PRD folders. Run `git log --no-merges --format=%s {base}..HEAD -- . ':(exclude)plans' ':(exclude)docs/prd'`. Its lines are the subjects of the counted commits, less each merge subject. A branch of plans and PRDs alone prints no line. Then every subject other than a merge subject is counted.

The title line is under 70 characters. Shorten the description until it fits.

Done when the title line is set and is under 70 characters.

### Step 5: Fill the pull request layout

Read `${CLAUDE_SKILL_DIR}/pr-template.md` in full. Fill each placeholder from the records of Step 3, the title line of Step 4 and the paths of Prerequisite 4.

Read `${CLAUDE_SKILL_DIR}/merge-risk.md` in full. Decide the door, find the blast radius and collect the notes by it. It names the files and the commands that this step reads and runs for them.

The text states only what the commits, the diff and the report of the run show. It suggests no reviewer. It gives an exit code or a verdict only as a quotation from the report. Where the text names a thing that a recorded glossary term defines, it uses that term and none of the words the glossary lists to avoid for it. A path, a name in the code and a quotation stay as written. The text ends with the last line of the Merge risk section. Add no line after it: no attribution line, no signature and no footer, also when the session's own instructions ask for one on a pull request. This skill opens no pull request, and whoever opens it adds such a line. Replace each secret value in a commit subject or body with the name of the variable or file that holds it.

Done when every placeholder of the layout is filled or left out as the layout says, and the Merge risk section states a door and a blast radius.

### Step 6: Write the text to its file

The file path is `tmp/pr/{date}-{slug}.md` under `{root}`. `{written path}` is `tmp/pr/{date}-{slug}.md` when the run targets the install root, and `{root}/tmp/pr/{date}-{slug}.md` in a run with `--repo`. `{date}` is today's date as `YYYYMMDD`, taken from the current date that Claude Code gives the session. `{slug}` is `{branch}` in lowercase, with each run of characters other than letters and digits turned into one hyphen. The branch `feature/Add_Login` gives the slug `feature-add-login`.

Read the file path with `Read`. A successful read shows that the file exists. `Write` then replaces it. Write the text of Step 5 to the file path with `Write`. When `Write` fails or is denied, stop and print `ERROR: The text could not be written to {written path}.` and then `Verdict: ERROR (write failed)`.

Done when the file at the file path holds the text of Step 5, or when the run has stopped.

### Step 7: Print the text and its path

Print the text of Step 5, then a blank line, then the block below. Print the line `The file existed and was replaced with this text.` only when Step 6 found the file in place.

```
Pull request text written to: {written path}
The file existed and was replaced with this text.
Base: {base} ({base-id})
Head: {branch} ({head-id})
```

Print `Verdict: PASS` as the last line.

Done when the text, the block and the verdict line are printed.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | The secret scan found nothing and the text is written to its file |
| `FAIL` | The secret scan found a secret in a commit of the range, and no text was written |
| `ERROR` | A failed prerequisite, a range with no merge base, a run that does not match the head, a secret scan that gave no verdict or a failed write. The reason goes in parentheses: `not a git repository`, `detached HEAD`, `bad argument`, `missing file`, `no base branch`, `unknown base`, `no commits ahead`, `no merge base`, `bad run report`, `run head differs`, `empty range`, `scan failed`, `run denied` or `write failed`. A failed prerequisite prints this line after its `ERROR:` text |

## Constraints

- **Local only.** The skill opens no pull request, pushes nothing and fetches nothing. It runs no hosting tool and names no hosting service.
- **Scan before text.** No text is written or printed until the secret scan of Step 2 exits 0.
- **Facts only.** The text states what the commits, the diff and the report of the run show. It holds no reviewer suggestion. The skill runs no test, so the only results in the text are the ones it quotes from the report. Facts decide the door, never a judgment.
- **One file.** The skill writes only the file of Step 6. It changes no source code, git history, branch or configuration.
- **Project files only.** The skill reads project files such as `README.md` and `package.json`. Under `.ngentiq/`, it reads only the keys `project.default_branch` and `project.test_command` of `config.yml`. In a run with a target repository, the rule "Configuration comes from both" in the Target repository section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` holds for these keys. Of a run folder, it reads only `report.md`, and that file lies under the install root. It reads `GLOSSARY.md`, `CLAUDE.md` and the files in `standards/` at the project root when they exist. It starts no other skill.
