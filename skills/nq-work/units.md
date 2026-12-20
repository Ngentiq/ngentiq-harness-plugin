<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Units

`nq-work`, `nq-implement` and `nq-orchestrate` read the sections below. Every skill that takes `--repo` reads the Target repository section, which also defines a run across repositories. `nq-work`, `nq-build`, `nq-validate`, `nq-generate-prd` and `nq-review-prd` read the Repository paragraph section. `nq-work`, `nq-orchestrate`, `nq-build` and `nq-open-pr` read the Protected branch section. `nq-work` and `nq-orchestrate` read the Project commands section.

## Unit

A unit is one agent, one fence and one build-test cycle. The fence is the set of paths that the agent may change. The agent works in its own git worktree and commits the unit on its own branch. A planned unit has a unit file. A unit run from an ask has none, and the run keeps its state. A fix slice is one more agent run for a unit, to repair a check's finding.

## Target repository

The install root is the folder the session started in. The target repository `{repo}` is the one git repository that a run changes. By default `{repo}` is the install root. A run names another folder with `--repo <folder>`. `{repo}` is then the full path that `git -C <folder> rev-parse --show-toplevel` prints. A folder for which that command fails is no git repository, and the skill stops with an `ERROR:` line.

A run has a target repository when `{repo}` is not the install root. In such a run, "the project root" in every skill of the run means `{repo}`, and these rules hold:

- **Project paths lie under `{repo}`.** A project path such as `docs/prd/` or `tmp/pr/` is relative to `{repo}`. Read, write and list it by its full path, such as `{repo}/docs/prd/`.
- **Git names the repository.** Every git command is written `git -C {repo} ...`.
- **A project command runs in the repository.** A project command, such as the test command, runs as `cd {repo} && {command}`, with no parentheses, with `{repo}` written as a full path and with `{command}` exactly as configured.
- **No command relies on the shell's folder.** That form can leave the session's shell in `{repo}`. Every command names its folder, so the shell's folder never decides where a command runs.
- **The repository lies inside the session's folders.** Claude Code lets a session change only into its own folders. When it refuses the `cd` into `{repo}`, stop the run and tell the user to add the folder with `/add-dir` and to run the command again.
- **Run records stay in the install root.** The run folder under `tmp/nq-work/`, the results folder under `tmp/nq-build/` and the results files under `tmp/validate/` lie under the install root, never under `{repo}`. A skill or an agent of the run gets such a file by its full path.
- **Plan folders follow `plans.commit`.** The Plan folder section says whether the `plans/` folder lies under the install root or under `{repo}`.
- **Configuration comes from both.** The run reads `{repo}/.ngentiq/config.yml` first and takes each key that the file lacks from the install root's `.ngentiq/config.yml`.
- **The repository is passed on.** A skill of the run that invokes another skill adds `--repo {repo}` to that skill's arguments.

When `{repo}` is the install root, a skill leaves out `git -C {repo}` and the `cd {repo} && ...` form, and adds no `--repo`.

A run across repositories is an `nq-implement` run that names two or more repositories, each with its own `--repo <folder>`. `nq-implement` settles the contract between the repositories before it cuts a unit. The contract is each thing that one repository provides and another uses, with its exact shape. Each repository then gets its own plan folder and its own `nq-work` run, so each has its own work branch, its own worktrees and its own pull request. Inside each of those runs, `{repo}` is that one repository, and the rules above hold as written.

## Repository paragraph

A skill that sends a prompt to an agent fills the placeholder `{repository paragraph}` of that prompt from this section. In a run with a target repository, the placeholder is the paragraph below.

```
Repository: {repo}. Your shell starts in another folder and forgets a
`cd` between calls. Run git as `git -C {repo}`, and name each project
file by its full path under {repo}.
```

Without a target repository, write the one line `Project folder: {install root}. Your shell starts in that folder.` in place of the `Repository:` paragraph, with the install root as a full path.

## Protected branch

A protected branch is `main`, `master` or a branch listed in `git.protected_branches` of `.ngentiq/config.yml`. A comma-separated string counts as a list.

## Plan folder

A plan folder is `plans/P-{NNN}-{slug}/`, the folder that `nq-plan-feature` numbers. It holds the hand-off file and the unit files of one plan. `plans.commit` in `.ngentiq/config.yml` decides where the `plans/` folder lies and whether git holds the plan folder. A missing key is `false`.

| `plans.commit` | The `plans/` folder lies under | Commits | Unit files |
|----------------|--------------------------------|---------|------------|
| `false` | The install root, also in a run with a target repository | No skill commits a plan folder | No agent changes a unit file. `nq-orchestrate` writes each state with Edit |
| `true` | `{repo}` | `nq-work` commits the plan folder on the work branch | The agent writes `done` in its own commit. `nq-orchestrate` commits `failed` and `skipped` |

Every skill writes a plan folder as `plans/P-{NNN}-{slug}/`. That path is relative to the folder that the table names. In a run with a target repository, read, write and list a plan folder by its full path. A skill takes the folder after `--plan` as the user gives it. A relative folder there is relative to the folder that the table names too.

A PRD under `docs/prd/` is a project path in both cases. It lies under `{repo}`, and `nq-work` commits it.

## Unit file

A planned unit has one unit file, `plans/P-{NNN}-{slug}/T-{NNN}.md`, in its plan folder. `T-{NNN}` numbers the units of one folder from `T-001`, padded with zeros to three digits.

| Key | Value |
|-----|-------|
| `status` | One state from the States section |
| `depends-on` | The units that must be `done` before this unit starts, such as `[T-001]`, or `[]` |
| `requirements` | The PRD requirement ids that the unit serves, when a PRD is the source, or `[]` |
| `fixes` | On a fix unit only, the path of the results file whose finding the unit fixes, or the deciding command that failed |

```markdown
---
status: pending
depends-on: []
requirements: []
---

# T-{NNN}: {unit title}

## Description

{What the unit changes and why, in two to four sentences. A fix unit quotes its finding word for word.}

## Scope

| Item | Paths |
|------|-------|
| Files to create | {paths, or "none"} |
| Files to modify | {paths, or "none"} |
| Files to delete | {paths, or "none"} |

## Acceptance criteria

- [ ] {A criterion that a command or a read can check}

## Notes

{Rulings, pitfalls and the key facts of an earlier attempt. Leave the section out when it is empty.}
```

The fence of a planned unit is every path in its Scope table. With `plans.commit` set to `true`, the fence also holds the unit's own unit file.

## States

| State | Meaning | Written by |
|-------|---------|------------|
| `pending` | Not started, or reset for a new run | The skill that writes the unit file, or `nq-work` when a run starts |
| `done` | Committed by the agent and merged into the work branch | `nq-orchestrate`, with Edit after the merge. With `plans.commit` set to `true`, the agent, in its own commit |
| `failed` | Ended without a merge | `nq-orchestrate` |
| `skipped` | Not started, because a unit it depends on is `failed` or `skipped` | `nq-orchestrate` |

With `plans.commit` set to `true`, `nq-work` commits each `pending` unit file on the work branch, and `nq-orchestrate` commits each `failed` and `skipped` unit file there. Otherwise no skill commits a unit file. In both cases the unit files decide over any printed row.

## Hand-off file

Each plan folder has one hand-off file, `plans/P-{NNN}-{slug}/handoff.md`, at the place that the Plan folder section sets. It holds YAML frontmatter and then markdown sections.

| Key | Written by | Value |
|-----|------------|-------|
| `source_kind` | `nq-implement` | `ask`, `feature-plan` or `prd` |
| `source` | `nq-implement` | The literal `ask`, or the path of the feature plan or the PRD file |
| `prd` | `nq-implement` | The PRD number in double quotes, such as `"017"`, when a PRD is the source, or empty |
| `repository` | `nq-implement`, or `nq-work` for a file that lacks the key | The full path of the target repository `{repo}` |
| `branch` | `nq-work` | The work branch |
| `base` | `nq-work` | The work branch commit before the first unit. It is written once and never changed |

A hand-off file with no `repository` key counts as the install root's. A skill that looks for the plan folder of a PRD matches `prd` and `repository` together, so two repositories under one install root can each have a PRD 001. A run whose `{repo}` is another repository than the hand-off file's stops with the reason `wrong repository`.

The body holds `# Ask 1`, the ask and its clarifications. Each later ask is appended as `# Ask 2`, `# Ask 3` and so on. When a PRD is the source, the body also holds `# Requirements`, with each PRD requirement in full.

In a run across repositories, the body also holds `# Contract`, the contract between the repositories in full, as `nq-implement` settled it. Every plan folder of the run holds the same `# Contract` text. A unit that builds or uses a part of the contract quotes that part word for word in its Description or its Notes, because the unit's agent gets its brief and never the hand-off file.

## Planning rules

- **Paths exist.** Every file that a unit modifies or deletes exists already or is created by a unit in its `depends-on` chain.
- **Shared paths are ordered.** Two units whose fences share a path get a `depends-on` edge.
- **Reliance is ordered.** A unit that relies on a file that another unit creates or changes gets a `depends-on` edge to that unit. This holds when the two fences share no path.
- **The fence holds what the change drags along.** A unit's fence holds each existing file that must change with the unit's own files for the project's commands to pass. Those are the tests of each behaviour that the unit alters, a file that lists the files of a folder, such as a project file or an index, and a file that a command of the project writes or compares, such as a snapshot or generated code. Before a fence is written, search the repository for each name that the unit changes or removes, and add each file that the search finds and that the change breaks.
- **Edges point back.** Every `depends-on` entry names a lower-numbered unit of the same folder.
- **One cycle each.** A change too wide for one build-test cycle is split into several units.

## Agent brief

The skill that starts an agent fills this template and sends it as the agent's prompt. It fills a placeholder at every place the template holds it, so the prompt names the worktree by its full path in each command and holds no `{worktree path}`. A planned unit fills it from the unit file. A unit run from an ask fills it from the run. The project's commands come from `.ngentiq/config.yml`.

```
You are the agent for one unit. You work in your own git worktree and
change only the paths of your fence.

Unit file: {unit file}
Requirement: {requirement}
Fence: {fence}
Worktree: {worktree path}
Base commit: {base commit}
Test command: {test command}
Check commands: {check commands}
Project rules: {project rules}
Failure: {failure}

Your shell does not start in the worktree, and it forgets a `cd` between
calls. The fence paths and the unit file path are relative to the
worktree. Read and write each file by its full path under the worktree.
Run git as `git -C {worktree path}`. Run the test command and each check
command as `cd {worktree path} && {command}`, with no parentheses.

Run `git -C {worktree path} rev-parse HEAD` first. When it prints
another commit than the base commit, change nothing and report BLOCKED
with both commits.

Write the change and its tests inside the fence, by the test rules
below. A testing rule of the project wins where it says something else.
- Test behaviour that a user or a caller can observe, through the
  public interface of the module that owns it. Write no test per
  function, and none for a getter, a pass-through, generated code or
  configuration.
- Let the project's own modules run for real. Replace only a system
  that the project does not control, the clock and random values.
- Where the project's code meets its own database or its own routes,
  test against the real dependency when the project has a way to run
  it. Test a screen through what a person sees and does.
- Test one function alone only when a rule lives whole in it.
- Take each expected value from the requirement, never from a run of
  the code.
- When the change alters a behaviour, change its existing test. When
  it removes a behaviour, delete its test. When it only moves code,
  change no test.
- Write no test that no fault in the code would fail.

When the change cannot be finished without a change to a path outside
your fence, such as a test that the change breaks, change no such path.
Keep your work in the worktree, commit nothing and report NEED-INPUT
with each such path and one line of reason for it. A message may then
give you a wider fence. Finish the unit by it.

Run the test command
and each check command. Some commands need files that git ignores, such
as installed packages. A new worktree holds only tracked files, so you
may have to install the project's dependencies before the project's
commands can start. Report such a command as not run when it cannot
start. A command that cannot start is no failure.

{done line}

Commit with `git -C {worktree path} add` on your changed paths, then
`git -C {worktree path} commit -m '<message>'` with a conventional
message.

{shell rule}

End with one report:
- COMPLETE, FAILED, BLOCKED or NEED-INPUT
- Commit: {the commit id}
- Branch: {your branch}
- Changed paths: {each path}
- Tests: {each behaviour with a new or changed test, and each behaviour left without one, with the reason}
- Commands: {each command run, with its exit code, or "not run" with the reason}
```

The test rules of the template are the short form of `test-patterns.md` in the folder of `nq-generate-tests`. A change to one goes into the other. The brief holds the short form and no path to that file, because an agent reads a file of the plugin only when the session's permissions allow the plugin's folder. In a headless run on 2026-12-08, with no rule that allows the folder, the Read tool refused the agent that file, and it refused the session too.

| Placeholder | Value |
|-------------|-------|
| `{unit file}` | With `plans.commit` set to `true`, the unit file path of a planned unit. Otherwise `none` |
| `{requirement}` | The requirement from the ask, the PRD or the finding, word for word. A planned unit gives its Description and its Acceptance criteria. When `{unit file}` is `none`, a planned unit gives its Notes too |
| `{fence}` | Each fence path of the unit |
| `{worktree path}` | The full path of the worktree that `nq-orchestrate` made for the agent |
| `{base commit}` | The full id of the work branch commit that the worktree starts from |
| `{test command}` | `project.test_command`, or `none configured` when it is empty |
| `{check commands}` | Each `verification.check_commands` entry, as its `name` and its `command`. With no entry, `none configured` |
| `{project rules}` | Each rule of the project's `CLAUDE.md` that binds a file the unit writes or a command the unit runs, word for word, such as a notice that every file carries. With no `CLAUDE.md`, or with no such rule, `none` |
| `{failure}` | On a fix slice, the failing command and its output, or the finding, word for word, with any earlier branch that `nq-orchestrate` names. A first run leaves out the whole `Failure:` line |
| `{done line}` | For a planned unit with `plans.commit` set to `true`, `Set status: done in {unit file} in the same commit, and change no other line of that file.` Otherwise nothing |
| `{shell rule}` | The paragraph below this table. When `shell.one_command_rule` in `.ngentiq/config.yml` is `false`, nothing |

```
A shell call does one thing and returns that one command's exit code,
and no command relies on the folder the shell is in. Run each shell
command alone, with no `&&`, `||`, `;`, subshell, command substitution,
redirect to a file or `cd`. Two forms are allowed. The first is a
read-only pipe: `grep`, `find`, `ls` or a git read, piped into `head`,
`tail`, `wc`, `sort`, `uniq` or `cut`. The second is
`cd {folder} && {command}`, with no parentheses and with `{folder}`
written as a full path, which runs one project command in another
folder. A git command takes `git -C {folder}` and never that form.
When you do not run a command as it was given to you, name the command
and say what you ran instead.
```

The brief holds that paragraph in full in place of `{shell rule}`. Inside the paragraph, `{folder}` and `{command}` stay as written. They stand for any folder and any command. The agent fills the placeholders of its report.

The commands that the agent runs are no verdict. The skill that merges the units runs the commands on the merged result.

## Project commands

The project's commands are `project.test_command` and each entry of `verification.check_commands` in `.ngentiq/config.yml`. `nq-orchestrate` runs them after a batch of merges, and `nq-work` runs them as its deciding commands. Both run each command through the plugin's program, with one Bash call for each command. An empty test command is recorded as `not configured`, with no call.

| Command | Call |
|---------|------|
| The test command | `node "${CLAUDE_PLUGIN_ROOT}/dist/cli/run-command.js" --test --since {since}` |
| A check command | `node "${CLAUDE_PLUGIN_ROOT}/dist/cli/run-command.js" {name} --since {since}`, with `{name}` in single quotes when it holds a space |

`{since}` is the commit that the step names. In a run with a target repository, each call ends with `--repo {repo}`, with `{repo}` written as a full path. The program reads the command from `.ngentiq/config.yml` by the rule of the Target repository section and runs it in the project root, exactly as configured. It writes the whole output of the command to a log file under `tmp/nq-commands/` in the install root. It prints the lines below and nothing else of the output, so a command that passes puts four lines into the session.

```
Command: {name}: {command}
Result: {passed or failed}
Exit code: {exit code}
Log: {log file}
Last {n} lines:
{the last 40 lines of the output, for a failed command only}
```

A command that the program skips did not run, so it has no exit code and no log file. The program prints two lines for it.

```
Command: {name}: {command}
Result: skipped, no file changed since {since} lies under its paths
```

The program's own exit code is the command's exit code. Take the first row that matches.

| What the call returns | Record |
|-----------------------|--------|
| A `Result:` line that starts with `skipped` | `skipped`. It is no failure |
| `Result: passed` | Exit code 0 |
| `Result: failed` | The exit code of the `Exit code:` line. The failure of the command is the lines after `Last {n} lines:`, word for word. Read the log file only when those lines do not show the fault |
| No `Result:` line, because the program did not start or Claude Code denied the call | Run the command itself with one Bash call, exactly as configured. In a run with a target repository, that call is `cd {repo} && {command}`. Record its exit code, and take the last 40 lines of its output as the failure of a command that did not exit 0. A command that Claude Code denies here is recorded as `not run`, and it is no failure |

A check command may name the paths that make it needed, with the key `paths`. Each entry is a file or a folder of the project, and a folder covers every file under it. An entry that starts with `!` takes its files out, and a list with only such entries covers every other file. The program skips a check command when no file that changed between `{since}` and HEAD lies under its `paths`. A check command with no `paths` runs for every change, and so does the test command.

```yaml
verification:
  check_commands:
    - name: web-test
      command: npm --prefix web test
      paths: [web/]
    - name: build
      command: dotnet build
      paths: ["!web/", "!docs/"]
```

Every skill's `allowed-tools` line grants the plugin's programs, so a session does not ask before a call of this program. The command that the program runs comes from `.ngentiq/config.yml` alone, and the program takes no command text as an argument.

## Run folder

A run writes its ask file, its review results, its secret scan results and its report to one run folder under the install root. A planned run uses `tmp/nq-work/P-{NNN}-{slug}/`, named after the plan folder. A run from an ask uses `tmp/nq-work/{YYYYMMDD}-{slug}/`, where `{YYYYMMDD}` is the run's start date. When that folder of a run from an ask exists at the run's start, the run adds the first free suffix of `-2`, `-3` and so on to the folder name. Look for the folder with a file search for `tmp/nq-work/{YYYYMMDD}-{slug}*/*`. A free name gives no match, which is no failure. Do not list the folder with `ls`, which fails on a missing folder and shows the person a failed command.

In a planned run, `{slug}` is the plan folder's name without `P-{NNN}-`. In a run from an ask, the skill that starts the run writes a name of two to five words for the change, such as `billing csv export`. `{slug}` is made from that name in lowercase, with each run of characters other than letters and digits replaced by one hyphen. Trim hyphens from both ends and cut the slug to at most 40 characters at the last whole word. An empty result is `work`. The validation results file stays at the path that `nq-validate` gives it. The report names that path.

## Limits

Each limit is read from `.ngentiq/config.yml`. A missing key takes the default. A value that is not a whole number of 0 or more takes the default, with a warning.

| Key | Default | Read by | Counts |
|-----|---------|---------|--------|
| `sdlc_pipeline.cycle_limits.verification_max` | 2 | `nq-orchestrate` | Fix slices for one unit |
| `sdlc_pipeline.cycle_limits.review_max` | 2 | `nq-work` | Fix rounds after the validation and the review |
