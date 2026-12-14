---
name: nq-status
description: Report the version of the ngentiq plugin and the health of the project's configuration.
when_to_use: Load it when the user asks whether the ngentiq plugin works, which version runs or whether the configuration is healthy, and use nq-setup to write the configuration file.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-status

This skill reads the plugin manifest and the project's configuration, says which branches the git guard protects, asks the remote whether the current branch is level with it, and prints the version, a table of health checks, the issues found and the next command to run. A missing or unreadable file is a reported state, so the skill always runs to the end. The skill changes no file.

## Steps

### Step 1: Read the plugin manifest

Read `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`. In this skill, `{name}` is the value of its `name` key, or `unknown` when the file holds no `name`. `{version}` is the value of its `version` key.

| State of the file | Version check | Detail |
|-------------------|---------------|--------|
| It holds a `version` | `OK` | `{version}` |
| It cannot be read, is not JSON or holds no `version` | `FAIL` | `plugin.json has no version` |

Done when the Version check has a status and a detail.

### Step 2: Check node

Run `node --version` with one Bash call. The command prints a line such as `v22.3.0`. The major number is the number between the `v` and the first dot.

| What happened | Node check | Detail |
|---------------|------------|--------|
| The major number is 20 or higher | `OK` | the printed line |
| The major number is below 20 | `FAIL` | `{line}, needs 20 or higher`, where `{line}` is the printed line |
| The command did not start | `FAIL` | `node not found` |
| The run was denied | `WARN` | `not checked` |

Done when the Node check has a status and a detail.

### Step 3: Check the configuration

Read `.ngentiq/config.yml`. When the file does not exist, the Configuration check is `WARN` with the detail `no .ngentiq/config.yml, run /nq-setup`. Skip the command below in that case.

When the file exists, run exactly this command with one Bash call:

```
node "${CLAUDE_PLUGIN_ROOT}/dist/cli/validate-data.js" .ngentiq/config.yml
```

The program prints `OK <path>` for a valid file. For an invalid file it prints lines of the form `INVALID <path>: <where>: <reason>`. In those lines, `<path>` is the file checked, `<where>` is the key or line at fault and `<reason>` says what is wrong with it.

| What happened | Configuration check | Detail |
|---------------|---------------------|--------|
| Exit 0 | `OK` | `valid` |
| One or more `INVALID` lines | `FAIL` | the first `INVALID` line |
| A denied run, a program that did not start, or any other exit | `WARN` | `not checked` |

Take two values from the file. In this skill, `{project}` is the value of `project.name`. A missing or empty `project.name` makes `{project}` the text `not set`. The Lint gate check is `OK` when `verification.check_commands` holds an entry whose `name` starts with `lint-`. Its detail is that entry's `name`. With no such entry, the Lint gate check is `WARN` with the detail `no lint-* check command, run /nq-setup-lint`. A missing file or a file that does not parse gives `{project}` as `not set` and no entry.

The Protected branches check is `OK` when `git.protected_branches` holds one or more entries. Its detail is the entries, joined by a comma and a space. A comma-separated string counts as a list. With no entry, with no file or with a file that does not parse, the check is `WARN` with the detail `no list, so the git guard protects main and master only, run /nq-setup`. The guard then lets an agent push any other branch, which leaves a main branch of another name unprotected.

Done when the Configuration check, the Lint gate check and the Protected branches check each have a status and a detail, and `{project}` has a value.

### Step 4: Check the branch against its remote

The person may have merged, pushed or pulled outside the session, so this step asks the remote and trusts no earlier reading. Run each command below with one Bash call. Stop at the first row of the first table that matches.

| Command | What happened | Branch check | Detail |
|---------|---------------|--------------|--------|
| `git rev-parse --abbrev-ref HEAD` | It fails | `OK` | `not a git repository` |
| The same command | It prints `HEAD` | `OK` | `detached HEAD` |
| `git for-each-ref --format="%(upstream:short)" refs/heads/{branch}`, where `{branch}` is the name the first command printed | It prints nothing | `OK` | `{branch} has no upstream branch` |

The second command exits 0 for a branch with no upstream, so a new branch shows no failed command. Otherwise it printed `{upstream}`, such as `origin/main`. `{remote}` is its text before the first `/`, and `{name}` is the rest. Run `git ls-remote --heads {remote} refs/heads/{name}`. The first word of its output line is `{remote id}`. Run `git rev-parse HEAD` for `{local id}`.

| What happened | Branch check | Detail |
|---------------|--------------|--------|
| `git ls-remote` was denied or failed | `WARN` | `not checked` |
| It printed no line | `OK` | `no branch {name} on {remote}` |
| `{remote id}` equals `{local id}` | `OK` | `level with {upstream}` |
| `git merge-base --is-ancestor {remote id} HEAD` exits 0 | `OK` | `holds commits that {upstream} lacks` |
| Any other exit of that command | `WARN` | `{upstream} holds commits that {branch} lacks` |

Done when the Branch check has a status and a detail.

### Step 5: Print the result

Read `${CLAUDE_SKILL_DIR}/layout.md` in full. Print the result in its layout. Print the verdict line last.

Done when the result is printed in the layout and the verdict line is printed last.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | No check is `FAIL`. A `WARN` check does not change the verdict. |
| `FAIL` | One or more checks are `FAIL`. |

## Constraints

- **Read only.** Change no file and fix nothing. The Issues list names each fix for the user to run.
- **Always finish.** A missing file, an unreadable file, a denied command or a failed command sets the status of its check and the run goes on to the next step.
- **Listed checks only.** Run only the checks of Steps 1 to 4.
- **Read, never recall.** Every status comes from a command or a file read in this run. A fact from earlier in the session is not a reading.
