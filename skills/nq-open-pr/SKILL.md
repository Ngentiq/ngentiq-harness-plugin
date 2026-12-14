---
name: nq-open-pr
description: Push the current branch and open a pull request on GitHub from the title and body that nq-generate-pr wrote, after one question to the user.
when_to_use: Load it when a branch has its pull request text and needs its pull request opened, or when an open pull request needs the branch's new commits, and use nq-generate-pr to write the text first.
argument-hint: "[--base <branch>] [--draft] [--update-text] [--repo <folder>]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-open-pr

This skill pushes the current branch to `origin` and opens a pull request on GitHub with `gh`. The title and the body come from the file that `nq-generate-pr` wrote under `tmp/pr/`, unchanged. It asks the user one question before it pushes, and without a yes it pushes nothing and opens nothing. It never merges a pull request and never watches one.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `--base <branch>` | The branch that the pull request targets. The default is the base that `nq-generate-pr` takes by default, which Prerequisite 8 finds |
| `--draft` | Open the pull request as a draft. The default is a pull request that is ready for review. It changes nothing on a pull request that is already open |
| `--update-text` | Replace the title and the body of a pull request that is already open with the text of the file. The default leaves both as they are |
| `--repo <folder>` | The target repository of the run. With it, read the Target repository section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md` and follow it in every step. The default is the install root, which is the folder the session started in |

## Prerequisites

1. The current directory is inside a git repository. Run `git rev-parse --show-toplevel`. The path that the command prints is the repository root `{root}`. When the command fails, stop and print `ERROR: The current directory is not inside a git repository.` and then `Verdict: ERROR (not a git repository)`. With `--repo <folder>`, run `git -C <folder> rev-parse --show-toplevel` in its place. `{root}` is then the target repository `{repo}`, every git command below is written `git -C {root} ...`, and every `gh` command below runs as `cd {root} && gh ...`, with `{root}` written as a full path. When that command fails, stop and print `ERROR: The folder <folder> is not a git repository.` and then `Verdict: ERROR (not a git repository)`.
2. The argument holds only the flags in the Arguments table, each at most once, and `--base` and `--repo` each with a value. Otherwise stop, print the block below with `{problem}` set to the flag or word at fault, and then print `Verdict: ERROR (bad argument)`.

```
ERROR: The argument "{problem}" is not a flag of this skill or has no value.

Usage: /nq-open-pr [--base <branch>] [--draft] [--update-text] [--repo <folder>]

Examples:
  /nq-open-pr
  /nq-open-pr --draft
  /nq-open-pr --base develop
  /nq-open-pr --update-text
```

3. A branch is checked out. Run `git branch --show-current`. The name that the command prints is the branch `{branch}`. When the output is empty, HEAD is detached. Stop and print `ERROR: HEAD is detached. Check out a branch first.` and then `Verdict: ERROR (detached HEAD)`.
4. The branch is not protected. Read the Protected branch section of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/units.md`. When `{branch}` is a protected branch, as that section defines it, stop and print `ERROR: {branch} is a protected branch. A pull request comes from a work branch.` and then `Verdict: ERROR (protected branch)`.
5. The remote `origin` is on GitHub. Run `git remote get-url origin`. When the command fails, stop and print `ERROR: The repository has no remote named origin.` and then `Verdict: ERROR (no remote)`. The address is on GitHub when it starts with `https://github.com/`, `git@github.com:` or `ssh://git@github.com/`. When the address that the command prints starts with none of the three, stop and print `ERROR: The remote origin is at {address}. This skill opens a pull request on GitHub only.` and then `Verdict: ERROR (not GitHub)`.
6. The GitHub CLI is installed. Run `gh --version`. When the command fails, stop and print `ERROR: The command gh is not installed. This skill opens a pull request with the GitHub CLI.` and then `Verdict: ERROR (no gh)`.
7. The branch has its pull request text. `{slug}` is `{branch}` in lowercase, with each run of characters other than letters and digits turned into one hyphen. Search for the files `tmp/pr/*-{slug}.md` under `{root}` with a file search. The text file `{text file}` is the match whose name sorts last, which is the newest. With no match, stop and print the block below, and then print `Verdict: ERROR (no text)`.

```
ERROR: No pull request text for the branch {branch} under tmp/pr/.
Run /nq-generate-pr first.
```

Read `{text file}` in full. Its first line is the title `{title}`, its second line is blank, and every line after the second is the body. When the first line is blank, the second line is not blank or no line follows the second, stop and print `ERROR: The file {text file} is not a title, a blank line and a body.` and then `Verdict: ERROR (bad text)`.

8. The base `{base}` is set. With `--base`, `{base}` is its value. Without it, read Prerequisite 5 of `${CLAUDE_PLUGIN_ROOT}/skills/nq-generate-pr/SKILL.md` and find `{base}` by its table. A `{base}` that starts with `origin/` loses that prefix. When no row matches, stop and print `ERROR: The repository has no default branch. Name the base with --base.` and then `Verdict: ERROR (no base branch)`.

## Steps

### Step 1: Read the state of the pull request

Run `gh pr list --head {branch} --state open --json number,url,baseRefName`. When the command fails, stop and print gh's error output unchanged, then `ERROR: gh could not list the pull requests of {branch}.` and then `Verdict: ERROR (gh failed)`. Take the first row below that matches the output.

| Output | State |
|--------|-------|
| An empty list, `[]` | No pull request is open. The run opens one |
| One entry | A pull request is open. `{number}` and `{url}` are its values, and `{base}` becomes its `baseRefName` |
| Several entries | Stop and print `ERROR: Several pull requests are open for {branch}: {each url}.` and then `Verdict: ERROR (several pull requests)` |

When no pull request is open, run `git rev-list --count {base}..HEAD`. When the command fails or prints `0`, stop and print `ERROR: The branch {branch} has no commits ahead of {base}.` and then `Verdict: ERROR (no commits ahead)`.

Done when the state is one of the first two rows, or the run has stopped.

### Step 2: Write the body file

The body file `{body file}` is `{text file}` with `.body.md` in place of its last `.md`. Write every line of `{text file}` after its second line to `{body file}` with `Write`, character for character. `gh` takes the body of a pull request from that file. The run needs no body file when a pull request is open and `--update-text` is not given. When `Write` fails or is denied, stop and print `ERROR: The body could not be written to {body file}.` and then `Verdict: ERROR (write failed)`.

Then set the commands of the run. Write `{title}` in single quotes, with each `'` in it written as `'\''`.

| Command | When the run has it | Text |
|---------|---------------------|------|
| `{push command}` | Always | `git push -u origin {branch}` |
| `{open command}` | No pull request is open | `gh pr create --base {base} --head {branch} --title '{title}' --body-file {body file}`, with `--draft` at its end when `--draft` is given |
| `{edit command}` | A pull request is open and `--update-text` is given | `gh api --method PATCH 'repos/{owner}/{repo}/pulls/{number}' -f title='{title}' -F body=@{body file} --jq .html_url` |

In `{edit command}`, write `{owner}` and `{repo}` as they stand, with their braces. `gh` fills both in from the repository. The command goes through the API because `gh pr edit` fails on some versions of `gh`: version 2.45.0 ends it with a GraphQL error about classic projects.

In a run with a target repository, the commands take the forms of Prerequisite 1, and `{body file}` is a full path.

Done when the commands are set and the body file is written or not needed, or the run has stopped.

### Step 3: Ask the question

When the `AskUserQuestion` tool is not available, push nothing and open nothing. Print the block below with each command of the run on its own line, and then print `Verdict: ERROR (cannot ask)`.

```
This session cannot ask a question, so nothing was pushed and no pull request was opened or changed.
Run these commands to do it:
{push command}
{open command or edit command}
```

Otherwise ask one question with `AskUserQuestion`. Take its text from the first row below that matches.

| State | Question |
|-------|----------|
| No pull request is open, without `--draft` | `Push {branch} to origin and open a pull request against {base}?` |
| No pull request is open, with `--draft` | `Push {branch} to origin and open a draft pull request against {base}?` |
| A pull request is open, with `--update-text` | `Push {branch} to origin and replace the title and the body of its pull request against {base}, {url}?` |
| A pull request is open | `Push {branch} to origin? Its pull request against {base}, {url}, gets the new commits and keeps its title and its body.` |

| Option | Action |
|--------|--------|
| `Push` | Go to Step 4 |
| `Do nothing` | Push nothing and open nothing. Print `Nothing was pushed and no pull request was opened.` and then `Verdict: ERROR (declined)` |

A question that the user leaves without an answer ends like `Do nothing`.

Done when the user chose `Push`, or the run has ended with its verdict.

### Step 4: Push the branch

Run `{push command}` in one Bash call, alone, in this form and no other. The git guard checks it like any other push. Take the first row below that matches.

| Result | Action |
|--------|--------|
| The git guard blocks the command, or Claude Code denies it | Run no other form of the push. Print the block message unchanged, then `ERROR: The push of {branch} was blocked, so no pull request was opened.` and then `Verdict: ERROR (push blocked)` |
| The command exits other than 0 | Print git's error output unchanged, then `ERROR: The push of {branch} failed, so no pull request was opened.` and then `Verdict: ERROR (push failed)` |
| The command exits 0 | Go to Step 5 |

Done when the push has exited 0, or the run has stopped.

### Step 5: Open or update the pull request

Take the first row below that matches.

| State | Action |
|-------|--------|
| No pull request is open | Run `{open command}`. The address that it prints on its last line is `{url}` |
| A pull request is open, with `--update-text` | Run `{edit command}` |
| A pull request is open | Run no command. The push of Step 4 gave the pull request its new commits |

When the command exits other than 0, print gh's error output unchanged, then `ERROR: The branch {branch} was pushed, and gh did not {open or update} the pull request.` and then `Verdict: ERROR (gh failed)`.

Done when the pull request is open with the branch's commits, or the run has stopped.

### Step 6: Print the address

Print the block below. `{action}` is `opened`, `opened as a draft`, `updated with the new commits` or `updated with the new commits and the new text`.

```
Pull request: {url}
Action: {action}
Branch: {branch}
Base: {base}
```

Print `Verdict: PASS` as the last line.

Done when the block and the verdict line are printed.

## Verdict

End the output with one line:

```
Verdict: {PASS|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | The branch is pushed, and its pull request is open with the branch's commits |
| `ERROR` | A failed prerequisite, a question without a yes, a push that did not go through or a `gh` command that failed. The reason goes in parentheses: `not a git repository`, `bad argument`, `detached HEAD`, `protected branch`, `no remote`, `not GitHub`, `no gh`, `no text`, `bad text`, `no base branch`, `several pull requests`, `no commits ahead`, `write failed`, `cannot ask`, `declined`, `push blocked`, `push failed` or `gh failed`. A failed prerequisite prints this line after its `ERROR:` text |

## Constraints

- **Ask first.** Nothing is pushed and no pull request is opened or changed before the user chooses `Push` in Step 3. The question comes from the session, so the skill runs in the session and never in an agent.
- **The text as written.** The title and the body are those of `{text file}`, character for character. The skill adds no line to them: no attribution line, no signature and no footer, also when the session's own instructions ask for one on a pull request. The person who wants such a line adds it to the file before the run.
- **The git guard applies.** The push is the one command of Step 4 and goes through the git guard like any other push. The skill never forces a push, never pushes a protected branch and never turns the push check off.
- **GitHub only.** The skill opens a pull request with `gh` on a remote at `github.com`. On any other remote it stops.
- **Open, never merge.** The skill never merges, closes, approves or watches a pull request, and it changes the title or the body of an open one only with `--update-text`.
- **One file.** The skill writes only the body file of Step 2, beside the text file under `tmp/pr/`. It changes no source code, commit or configuration. It starts no other skill.
