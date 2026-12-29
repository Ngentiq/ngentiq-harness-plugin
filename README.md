<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Ngentiq Harness

The Ngentiq Harness helps your AI coding agent plan, build, review and commit changes. Its Git guard blocks destructive Git commands and pushes to protected branches.

[Choose your client and install the harness](https://ngentiq.com/products/harness#install)

## Supported clients

| Client | Installation | Git guard |
|---|---|---|
| Claude Code | [Add the marketplace](#install-in-claude-code) in Claude Code 2.1.295 or later | Checks Bash commands with `PreToolUse` |
| Antigravity | [Register the plugin](#install-for-antigravity) with plugin and hook support | Checks `run_command` |
| Codex | [Install the skills](#install-for-codex) and approve the hook with `/hooks` | Checks Bash commands with `PreToolUse` |
| Grok Build (Cursor) | [Install the Cursor skills](#install-for-grok-build-cursor) | Checks `beforeShellExecution` |

This repository is a plugin marketplace with one plugin, `ngentiq`. It is open source under the Apache License 2.0. This version, 0.1.0-rc.8, is a release candidate of 0.1.0. Expect rough edges, and see "Known defects" below.

## What it needs

Install Git and Node.js 20 or later. Make sure your terminal can find `node`. You need no GitHub account to clone the public repository.

## Install in Claude Code

The default is an install for one folder. The plugin then runs only in sessions that start in that folder.

1. Start Claude Code in the folder where you want the plugin. From a folder that holds several repositories, see "Working from a folder that holds several repositories" first.
2. Add this repository as a marketplace:

   ```
   /plugin marketplace add Ngentiq/ngentiq-harness-plugin
   ```

   From a shell, `claude plugin marketplace add Ngentiq/ngentiq-harness-plugin` does the same.

3. Install the plugin:

   ```
   /plugin install ngentiq
   ```

   Claude Code shows the plugin's details and asks where to install it. Choose "Install for you, in this repo only". From a shell, `claude plugin install ngentiq@ngentiq --scope local` does the same.
4. Allow Claude Code to read the plugin's files. Each skill reads its instructions from the plugin's folder, which lies outside your project. Without a rule, Claude Code asks for permission to read them, and a session with nobody to answer is refused. Add this rule to `.claude/settings.local.json` in the folder. For an install for the whole account, add it to `~/.claude/settings.json`:

   ```json
   {
     "permissions": {
       "allow": ["Read(~/.claude/plugins/cache/ngentiq/**)"]
     }
   }
   ```

   The rule also covers each agent that a skill starts. A file that already has a `permissions.allow` list gets the one entry added to it. Every skill now carries a grant in its frontmatter for the plugin's files and programs, and this step stays until a full run of `nq-build` from an install under the plugin cache has passed without the rule.
5. Write the project's configuration file. The skill shows the values it found and asks before it writes `.ngentiq/config.yml`:

   ```
   /ngentiq:nq-setup
   ```

   The skill ends by naming the folders that git does not ignore yet: `tmp/`, `.claude/worktrees/` and `plans/`. Add those lines to `.gitignore`, then commit `.gitignore` and `.ngentiq/config.yml`, so every branch has them.
6. Check the result. The skill prints the plugin's version and a table of health checks, and ends with `Verdict: PASS` when no check failed:

   ```
   /ngentiq:nq-status
   ```

### Install for the whole account

Choose this when you want the plugin, and its git guard, in every project on the machine. Follow the same steps, and in step 3 choose "Install for you". From a shell, `claude plugin install ngentiq@ngentiq` installs for you by default. Then run `/ngentiq:nq-setup` once in each project.

Know this before you choose it. In a project with no `git.protected_branches` list, the git guard protects `main` and `master` and lets Claude Code push any other branch. A project whose main branch has another name is not protected until you list that branch. `/ngentiq:nq-setup` writes the list, and `/ngentiq:nq-status` warns while a project has none.

One more choice in step 3 installs the plugin for all collaborators on the repository. It writes the plugin into `.claude/settings.json`, which the repository shares. Committing that entry turns the plugin on for your collaborators and does not download it to their machines. Each collaborator runs `claude plugin install ngentiq@ngentiq --scope project` once per clone.

### Install for Antigravity

Clone this repository once, then run the installer from your project folder (or add `--global` for your whole account):

```bash
git clone https://github.com/Ngentiq/ngentiq-harness-plugin.git
node ngentiq-harness-plugin/install.mjs antigravity
```

Then run `nq-setup` once in the workspace to write `.ngentiq/config.yml`, and `nq-status` to verify the configuration.

### Install for Codex

Clone this repository once, then run the installer from your project folder (or add `--global`):

```bash
git clone https://github.com/Ngentiq/ngentiq-harness-plugin.git
node ngentiq-harness-plugin/install.mjs codex
```

In Codex, mark the workspace trusted in your Codex config and approve the git guard hook with `/hooks`.

### Install for Grok Build (Cursor)

Clone this repository once, then run the installer from your project folder (or add `--global`):

```bash
git clone https://github.com/Ngentiq/ngentiq-harness-plugin.git
node ngentiq-harness-plugin/install.mjs grok
```

This links all `nq-*` skills into `.cursor/skills/`, registers the fail-closed `beforeShellExecution` git guard in `.cursor/hooks.json`, and writes the runtime rule in `.cursor/rules/ngentiq.mdc`.

For Codex and Grok Build, ask your agent to run `nq-setup` in your project. Run `nq-status` to check the configuration.

## Update

For Antigravity, Codex and Grok Build, keep the clone in place. Pull the latest changes in the clone and repeat your install command in the original workspace. Use the same scope as before.


Claude Code does not update a marketplace that you added yourself unless you turn auto-update on for it. In a session, run `/plugin`, go to the Marketplaces tab, select this marketplace and turn auto-update on. To update by hand, run the first two commands in a terminal and the third in each open Claude Code session.

1. Refresh the marketplace's listing from this repository:

   ```
   claude plugin marketplace update ngentiq
   ```

2. Update the installed plugin:

   ```
   claude plugin update ngentiq@ngentiq
   ```

3. Move an open session to the new copy:

   ```
   /reload-plugins
   ```

An update leaves your `.ngentiq/config.yml` alone, because that file is in your project. `CHANGELOG.md` beside this file lists what changed in each version.

## The skills

In Claude Code, type a skill as `/ngentiq:<name>`. `/ngentiq:nq-list-capabilities` prints all of them with their arguments. Claude may also start a skill by itself when your request fits it. The skills marked "you only" run only when you type them.

### Set up and check the plugin

| Skill | What it does |
|---|---|
| `nq-setup` | Writes `.ngentiq/config.yml` from facts found in the project and your answers |
| `nq-setup-lint` | Registers the lint command that each project folder already declares as a check command |
| `nq-status` | Reports the plugin's version, the health of the project's configuration and whether the current branch is level with its remote |
| `nq-check-state` | Reads the present state of each pull request, issue, branch, file and step that a reply is about to name as done, open or waiting on you, and prints the readings in one table before the answer. Claude starts it when you ask what is done, what is left or what is next |
| `nq-list-capabilities` | Lists the plugin's skills and the project's custom skills. You only |
| `nq-onboard` | Reads the codebase one area at a time and writes one standards document per area, with a `file:line` reference for every rule |

### Build a change

| Skill | What it does |
|---|---|
| `nq-work` | Runs one ask from start to finish: agents write the change, then one blind validation, one code review, fix rounds and one checkpoint question to you |
| `nq-build` | Takes one feature from a description to its pull request, through the PRD, planning, work and pull request skills, and stops at the first stage that does not pass. Its last stage asks before it pushes the branch and opens the pull request |
| `nq-implement` | Cuts a PRD, a feature plan or a large ask into a plan folder of units, then hands the folder to `nq-work` |
| `nq-orchestrate` | Runs units, each by one agent in its own git worktree, checks each commit against its fence, merges it and runs the project's commands on the result |
| `nq-plan-feature` | Turns a feature description into a written plan of the files to change, the impact on other code, the tests and the build steps |
| `nq-refactor` | Restructures existing code in small tested transformations that keep its behavior |
| `nq-generate-tests` | Writes tests for the behaviour of source files that lack them, at the level each behaviour needs, in the style of the project's existing tests, and runs them |

### Write and track a PRD

A PRD is a product requirements document.

| Skill | What it does |
|---|---|
| `nq-generate-prd` | Writes a filled PRD from a feature description, grounded in the codebase, and adds it to the PRD index |
| `nq-review-prd` | Reviews one PRD for completeness, feasibility against the code and readiness to build, with a verdict |
| `nq-prd-status` | Moves one PRD to a new status and rebuilds the PRD index, or lists the status of every PRD |

### Check a change

| Skill | What it does |
|---|---|
| `nq-validate` | Checks a finished change against the ask, with one validator agent that never sees the author's account of the work |
| `nq-review-code` | Reviews a change or a set of files against the project's standards and lists the findings by severity. In a review of a change, it warns about a changed behaviour that has no changed test |
| `nq-check-architecture` | Checks a change or a set of files against the project's architecture rules and for new cycles of imports |
| `nq-check-test-coverage` | Runs the project's coverage command and takes the verdict from its exit code |
| `nq-lint-standards` | Runs the lint commands that the project already has and reports a verdict from their exit codes |
| `nq-scan-secrets` | Scans the staged changes, given paths or a commit range for secrets |
| `nq-enforce-commit` | Checks a commit message and its changed files against the project's commit conventions |

### Understand code and answer questions

| Skill | What it does |
|---|---|
| `nq-explain-code` | Explains the purpose, design, relationships and key patterns of a file or module |
| `nq-research` | Researches a question by splitting it into distinct parts and writes a cited summary |
| `nq-triple-pass` | Runs several identical agents on one task in parallel and puts their independent results in one file |

### Write documents

| Skill | What it does |
|---|---|
| `nq-generate-pr` | Writes the title and body of a pull request for the current branch, after a secret scan of its commits. With `--run <run folder>`, the body quotes the commands and the exit codes that a run of `nq-work` recorded. The body also says whether a revert can undo the change and which files import the changed ones |
| `nq-open-pr` | Pushes the current branch and opens a pull request on GitHub from the text that `nq-generate-pr` wrote, on your yes. `--draft` opens a draft. On a branch whose pull request is open, it pushes the new commits and leaves the title and the body, unless you give `--update-text` |
| `nq-generate-changelog` | Writes one release section of `CHANGELOG.md` from the git history. You only |
| `nq-generate-adr` | Writes one numbered Architecture Decision Record to `adrs/` from a decision you describe. You only |
| `nq-generate-runbook` | Writes an operational runbook for a named component or process. You only |
| `nq-write-plain` | Repairs the prose style of new text, named files or a passage without changing what the text claims |
| `nq-brief` | Writes the brief that starts a thread, an agent or a delegate, or that an issue carries for an agent, with one place for the work and the criteria that remove the worktrees and branches the reader made |
| `nq-hand-over` | Writes a hand-over file under `tmp/hand-over/` so that a fresh session continues the unfinished work of this one |
| `nq-agent-writing` | Applies the rules for a document that an agent reads, such as a skill, a `CLAUDE.md` or a brief: what goes where, and how each step ends |

### Add your own agents and skills

| Skill | What it does |
|---|---|
| `nq-create-agent` | Creates a custom agent file in `.claude/agents/` and adds it to `.ngentiq/registry.yml`. You only |
| `nq-create-skill` | Creates a custom skill in `.claude/skills/` and adds it to `.ngentiq/registry.yml`. You only |
| `nq-registry` | Lists, searches, registers, updates, archives and checks the custom agents and skills in `.ngentiq/registry.yml` |

### Look back at a run

| Skill | What it does |
|---|---|
| `nq-retro` | Reviews the management of a finished multi-agent run and proposes one adjustment for each defect it finds. You only |

## A first run

Pick a small change that one pass can write and test. Commit or set aside your own open changes first.

1. Give the change to `nq-work` in your own words:

   ```
   /ngentiq:nq-work add a --version flag to the command line tool
   ```

2. Answer what the run asks. The table below lists each question.
3. When the run ends with `Verdict: PASS`, write the pull request text:

   ```
   /ngentiq:nq-generate-pr --run <run folder>
   ```

   The run folder is the folder under `tmp/nq-work/` that holds the run's `report.md`. With it, the text quotes the commands of the run and their exit codes.

4. Open the pull request:

   ```
   /ngentiq:nq-open-pr
   ```

   It asks one question that names the branch and the base. It asks nothing when an earlier message of yours in the conversation already told the session to push that branch and open the pull request. On your yes it pushes the branch and opens the pull request on GitHub with `gh`, from the text of step 3, unchanged. `--draft` opens a draft. `nq-work` never pushes, tags or merges into a protected branch, and `nq-generate-pr` opens no pull request.

| When | What you are asked |
|---|---|
| After the session has read the code | One question per open point that changes the work, such as the scope or a choice between two designs. It asks nothing that the code answers |
| When a command runs | Claude Code's own permission prompt, unless the project already allows the command |
| At the checkpoint, once per run | `Accept`, `Change` or `Reject`. Before it asks, the run shows the live result, the numbers of the run and every finding of the validation and the review. `Change` asks which changes you want and runs them |
| When `nq-open-pr` runs, by hand or as the last stage of `nq-build` | Whether to push the branch and open its pull request against the base. Without your yes, nothing is pushed |

On `main`, `master` or another protected branch, the run creates a work branch named `nq/<date>-<name>` and asks nothing, since the new branch changes nothing on the protected one.

Between the questions, the session works as a manager and writes no part of the change. An agent writes the change in its own git worktree. The session merges the agent's commit into the work branch and runs your test command and check commands. Then one agent validates the change against your ask, and another reviews it against the project's standards. A finding that counts starts a fix round. A new worktree holds only tracked files, so an agent may have to install the project's dependencies before it can run the project's commands.

The run writes its report to `tmp/nq-work/<date>-<name>/report.md` and ends with one line: `Verdict: PASS`, `Verdict: FAIL` or `Verdict: ERROR`, with the reason in parentheses. An ask that is too large for one build and test cycle goes to `nq-implement`, which cuts it into units and runs them.

## Working from a folder that holds several repositories

The install root is the folder the session started in. The target repository is the one git repository that a run changes. By default it is the install root. When the install root holds several repositories as sub-folders, name the repository with `--repo`:

```
/ngentiq:nq-work add a CSV export to the billing page --repo services/api
```

`nq-work`, `nq-orchestrate`, `nq-implement`, `nq-build`, `nq-validate`, `nq-review-code`, `nq-scan-secrets`, `nq-generate-pr`, `nq-open-pr`, `nq-generate-prd`, `nq-review-prd` and `nq-prd-status` take `--repo <folder>`. The repository has to lie inside the session's folders. For a folder elsewhere, add it to the session with `/add-dir` first.

| Thing | Where it goes |
|---|---|
| Worktrees | `.claude/worktrees/<repository name>/` in the install root. Each agent commits on a branch named `nq-unit/<run>-<unit>-<n>`, and the run removes the worktree when the unit ends |
| Run records | `tmp/nq-work/`, `tmp/nq-build/` and `tmp/validate/` in the install root |
| Plan folders | `plans/P-<number>-<name>/` in the install root, and no skill commits them. With `plans.commit` set to `true`, they lie in the target repository and `nq-work` commits them on the work branch |
| PRDs | `docs/prd/` in the target repository. They are committed in both cases |
| Configuration | The run reads the target repository's `.ngentiq/config.yml` first and takes a key that the file lacks from the install root's file |

`nq-setup` offers the lines `tmp/`, `.claude/worktrees/` and `plans/` for `.gitignore` when git does not ignore those folders.

A change across repositories goes to `nq-implement`, with one `--repo` per repository:

```
/ngentiq:nq-implement show the rate limit on the account page --repo services/api --repo apps/web
```

`nq-implement` first writes down the contract between the repositories and asks you about each point that the code leaves open. Each repository then gets its own plan folder, work branch, checkpoint question and pull request.

With an install for one folder, a session started in a sub-folder repository loads no skill of the plugin. `nq-setup` offers to write a short note at the top of that repository's `CLAUDE.md`, which names the folder where the plugin is installed.

## Kinds of work

A skill runs in your session, on the model you picked. The plugin names no model for the session. Planning and the decisions of a run happen there, so pick your strongest model for `nq-work`, `nq-build`, `nq-implement` and `nq-plan-feature`.

The session's model runs the manager of the run, and a long run re-reads its whole conversation with each step. The blind validator, the unit agents, the reviewer and the secret scan agent run on Claude Opus 5.6, `claude-opus-5-6`, whichever model the session has.

Some skills start agents. Each agent has a kind of work, and the kind gives the agent's model and effort:

| Kind of work | What it covers | Model | Effort | Fallback on Opus 5.5 |
|---|---|---|---|---|
| Judgment | Hard technical problems, architecture and planning, open choices no test can settle, taking over work that is stuck | `claude-opus-5-6` | `medium` | `ngentiq:nq-judgment-5-5` |
| Assurance | Final blind validation, security review, audits of work that must not slip | `claude-opus-5-6` | `medium` | `ngentiq:nq-assurance-5-5` |
| Execution | Writing and changing code and tests, work a test or check can verify, area code review, refactors, migrations | `claude-opus-5-6` | `medium` | `ngentiq:nq-execution-5-5` |
| Authoring | Documentation, changelogs, pull request text, explanations | `claude-opus-5-6` | `medium` | `ngentiq:nq-authoring-5-5` |
| Scout | Read-only sweeps across many files. It never writes code | `claude-opus-5-6` | `medium` | `ngentiq:nq-scout-5-5` |

Every kind runs on Claude Opus 5.6 with the effort `medium`. The plugin ships one agent file per kind, `agents/nq-<kind>.md`, which names the model by its full id and the effort. The session starts the agent type of the row, such as `ngentiq:nq-execution`, and passes no model. No row uses the alias `opus`, because the alias is not a pinned version. No hook or check tests that a session starts the agent type of the row.

The plugin also ships one fallback agent file per kind, `agents/nq-<kind>-5-5.md`, on `claude-opus-5-5` with the effort `medium`. When an agent ends with `Agent terminated early due to an API error`, the session starts the same brief once more with the fallback agent type of the row and says so in its report. When that agent ends the same way, the session records the unit or the check as failed. When an agent's report opens with the line `⚠ This agent switched to <model> because its earlier model could not be used.`, the agent finished on a fallback model, and the session takes the result and names that model in its report.

Claude Code has its own fallback list, the key `fallbackModel` in `settings.json` or the flag `--fallback-model`. It is one list for the whole session, Claude Code applies it to agents, and it holds at most three models. This line in your own `settings.json` makes an agent continue on Opus 5.5 when Opus 5.6 is overloaded or not available. The plugin writes no settings file.

```json
"fallbackModel": ["claude-opus-5-5"]
```

To change a row, add a `model_selection` section to `.ngentiq/config.yml`. `nq-setup` does not write it.

```yaml
model_selection:
  execution:
    model: session
  scout:
    effort: low
```

With this example, execution agents run on the session's model with the effort `medium`, and scout agents run on `claude-opus-5-6` with the effort `low`. The section takes one optional entry per kind of work: `judgment`, `assurance`, `execution`, `authoring` and `scout`. A missing entry or key keeps the row's default.

| Key | Value |
|---|---|
| `model` | A model alias that the Agent tool of Claude Code takes: `sonnet`, `opus`, `haiku` or `fable`. `session` means the session's model |
| `effort` | `low`, `medium`, `high`, `xhigh` or `max` |

From version 2.1.354, Claude Code resolves the alias `sonnet` to Sonnet 5.6 and the alias `opus` to Opus 5.6. In an agent, an alias of the same family as the main conversation's model runs on the main conversation's version. The Agent tool takes an alias and no full id, so the plugin cannot name Sonnet 5.5 for a rerun. To get Sonnet 5.5 as the fallback of a `sonnet` row, add `claude-sonnet-5-5` to `fallbackModel`, or pin the alias with the environment variable `ANTHROPIC_DEFAULT_SONNET_MODEL`.

## The gates

A gate is a check that stops a fault before it goes further. These eight are the whole set.

| Gate | Fault it stops | When it runs | Run by |
|---|---|---|---|
| Git guard | A destructive git command, a push to a protected branch | Every Bash command | Claude Code, as a hook |
| Fence check | An agent's commit that touches a path outside its unit | Before each merge | The session |
| Project commands | A merge that breaks the tests or the checks | After each merge | The session, with the verdict from the exit codes |
| Blind validation | A change that does not do what was asked | After the units | One agent that never sees the author's account |
| Code review | A change that breaks the project's standards | After the units | One agent |
| Secret scan | A key or a token in the run's commits | Before the checkpoint, and again before pull request text | A program, with the verdict from its exit code |
| Checkpoint | Anything you do not accept | Once per run | You |
| PRD approval | A build from a PRD nobody approved | Before `nq-implement` cuts units | You |

A gate that is not a person decides from an exit code or from a verdict line in a results file, and never from an agent's own account of its work.

The secret scan runs before the checkpoint and before pull request text, and not at each commit. A secret that an agent commits stays in local history until that scan. When you push by hand before the checkpoint, you skip the scan.

## The git guard

Each client calls the guard through the hook in the supported clients table. The examples below use Claude Code.

| Blocked | Examples |
|---|---|
| A command that discards changed files | `git reset --hard`, `git restore <file>`, `git checkout -- <file>`, `git checkout <file>`, `git switch --discard-changes`, `git rm -f` |
| A command that removes untracked files | `git clean -f` |
| A command that drops a stash | `git stash drop`, `git stash clear` |
| A forced removal of a worktree | `git worktree remove --force` |
| A command that removes or overwrites a branch by force | `git branch -D`, `git branch -f`, `git branch -M`, `git checkout -B`, `git switch -C` |
| A push to a protected branch | `git push origin main`, when `main` is on the list |
| Any other push than `git push <remote> <branch>` | A forced push, a push that deletes a branch, a push of tags, `--all`, `--mirror`, a push of `HEAD`, a push that names no branch |

`git commit --amend`, `git rebase`, `git rm` with no force and `git checkout -b` pass.

### When it blocks

1. Read the block message. It names the command to run instead where a safe one exists. Where none exists, it tells Claude to ask you.
2. For a blocked push, check `git.protected_branches` in `.ngentiq/config.yml`. With an empty list or no list, the guard protects `main` and `master` only. `/ngentiq:nq-setup` writes the list.
3. Write the push as `git push <remote> <branch>`, with both names written out and nothing before `git`. For a repository in another folder, write `git -C <folder> push <remote> <branch>`.
4. When you want the blocked command itself, run it yourself in a terminal outside Claude Code. The guard reads only the commands that Claude Code runs.

`git.push_check: false` in `.ngentiq/config.yml` turns the check of pushes off. The guard then passes every push, a forced push included, and shows you a notice each time. The commands that destroy local work stay blocked.

### When the guard cannot start

When the guard's program cannot start, Claude Code refuses every Bash command until it can. The usual causes are these:

- The plugin's files are missing or incomplete, for example in the middle of an update.
- Node.js is not installed, or `node` is not on the path.

To get out, repair the cause and run `/reload-plugins`. To work without the plugin in the meantime, run `/plugin disable`, which opens the plugin panel in the session, and turn off `ngentiq` there. That also turns the guard off.

### Known limits

The guard reads the text of the command line. It cannot see these:

- A push or a blocked command that a script file runs.
- A variable that holds `git`.
- A script piped into a shell.
- A script given to `python3 -c` or to another interpreter.
- A git alias.

The guard does not block these rare low-level commands: `git update-ref -d`, `git read-tree --reset -u`, `git checkout-index -f` and `git reflog expire`.

The guard reads these forms wrongly and passes them:

- A shell given a script behind another command, such as `sudo bash -c '...'`, or after `env`, `time`, `command`, `nohup`, `timeout` or `nice`.
- A shell whose `-c` flag takes another word before the script, such as `bash -co pipefail '...'`.
- `git clean` with a pattern joined to its flags, such as `git clean -fe.tmp`.
- `git --attr-source <tree>` before a blocked subcommand.
- A word named `git` that is not the command, such as the user in `sudo -u git git reset --hard`.
- `git checkout -p` and `git checkout --pathspec-from-file=<file>`.

The guard blocks these forms though they destroy nothing, because it blocks what it cannot read. Write the command in its plain form:

- A one-word checkout after a global option or a prefix, such as `git --no-pager checkout main` or `sudo git checkout main`.
- A checkout of a name with braces, such as `git checkout @{-1}`.
- `git clean -nfd`, a dry run written with the force flag.

## Settings

All settings are keys of `.ngentiq/config.yml` in the project. `nq-setup` writes the first eight. You add the others by hand when you want them.

| Key | Default | What it does |
|---|---|---|
| `project.name` | None. Required | The project's name |
| `project.type` | None. Required | `monorepo` for a project with sub-projects, `single` for one without |
| `project.default_branch` | Not set | The default branch. `nq-generate-pr` takes it as the base branch |
| `project.test_command` | Not set | The command that runs the project's tests. A run takes its test verdict from this command's exit code |
| `monorepo.subprojects` | Not set | The folder and the name of each sub-project |
| `git.protected_branches` | No list, so the guard protects `main` and `master` | The branches that the guard lets no agent push to. A `*` matches any run of characters, so `release/*` covers `release/1.0` |
| `verification.fix_severity` | `error` | The lowest severity of finding that `nq-work` fixes. The validation and the review grade on one scale: `critical`, `error`, `warning` and `info`. With `error`, `nq-work` fixes the `critical` and `error` findings of both. With `warning`, it also fixes the `warning` findings of the validation, and the `warning` findings of the review on the lines a change touches. `nq-setup` recommends `warning` for a project with under 200 commits or with no commit older than 90 days |
| `verification.check_commands` | No command | The check commands of the project, each with a `name` and a `command`, such as a typecheck or a lint command. A run executes each one after the test command. An entry may also have `paths`, a list of files and folders. A run then skips the command when no changed file lies under them, and an entry that starts with `!` takes its files out |
| `git.push_check` | `true` | `false` turns off the guard's check of pushes |
| `worktrees.path` | `.claude/worktrees` under the install root | The folder that holds the agents' worktrees. A relative path is taken from the install root |
| `shell.one_command_rule` | `true` | With `true`, `nq-work`, `nq-orchestrate`, `nq-implement` and each agent run one command per shell call. `false` turns that rule off. The git guard still applies |
| `plans.commit` | `false` | With `true`, plan folders lie in the target repository and `nq-work` commits them on the work branch |
| `model_selection` | The table under "Kinds of work" | Overrides the model or the effort of a kind of work |
| `sdlc_pipeline.cycle_limits.verification_max` | `2` | The number of fix attempts for one unit |
| `sdlc_pipeline.cycle_limits.review_max` | `2` | The number of fix rounds after the validation and the review |

## Known defects

These defects are known in this version and wait for a later one.

| Skill | Defect | Workaround |
|---|---|---|
| `nq-review-prd` | It has no flag for a claim that the code neither holds nor contradicts, so two reviews of one PRD can give two verdicts. The count that decides whether it checks claims itself or starts agents is ambiguous too | Read the findings and not only the verdict. Reword or remove the claim in the PRD, then review again |
| `nq-generate-prd` | It has no instruction for a description that the code contradicts, and it names no fallback when it cannot ask you a question | Check your description against the code first, and read what the PRD says about existing code. Run the skill in a session where Claude can ask you questions |
| The PRD template | It has no form for a feature that creates no file, no value for a component that stays unchanged, no rule for who owns a risk, and nothing for a key that exists but is new to the skill | Fill those places in the PRD by hand before the review |
| `nq-prd-status` | Every open question stays `Open` in a PRD that moves to Approved | Close each open question in the PRD by hand |
| `nq-generate-pr` | It has no rule for a branch that holds more than one piece of work. It takes one `--prd` and one `--plan`, finds no plan folder from the diff, and can list `npm test` and `npm run test` as two commands | Keep one piece of work per branch. Otherwise name the PRD and the plan yourself and edit the text by hand |
| `nq-generate-pr` | It reads the whole diff, and a large diff can come back cut short. In one run that happened at 93 KB | Keep the branch small. For a large branch, check the text against the output of `git diff --stat` |
| `nq-review-code` | Two reviews of the same files can reach different verdicts. No rule chooses between two checks that both fit a fault. The skill does not say whether an uncaught exception in a command-line script is a crash. The checks are worded for code, with no rule for Markdown instruction files. A review of named paths has no diff, so it cannot limit its findings to the changed lines | Read the findings and not only the verdict. The checkpoint of `nq-work` lists every finding. Review a change with `--branch <ref>` or `--staged`, which have a diff |

## Report a defect

Open an issue in this repository's GitHub issues: https://github.com/Ngentiq/ngentiq-harness-plugin/issues. Put these in it:

- The plugin's version, from `/ngentiq:nq-status`, and the name and version of your AI client.
- The command you typed, with its arguments.
- What you expected, and what happened.
- The last lines of the output, with its `ERROR:` line or its `Verdict:` line.
- For a run of `nq-work`, the text of `report.md` from the run folder under `tmp/nq-work/`.

Leave out secrets and any code or text that you may not share.

## License

Every file in this repository is under the Apache License 2.0, whatever the notice line in the file says. The full text is in `LICENSE`, and `NOTICE` names Ngentiq LLC as the copyright holder. The Ngentiq names are trademarks of Ngentiq LLC, and the license gives no right to use them. The libraries this repository bundles keep their own licenses and are listed in `THIRD-PARTY-NOTICES.md`. The changes in each version are in `CHANGELOG.md`.
