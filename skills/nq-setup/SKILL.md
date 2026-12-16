---
name: nq-setup
description: Write the project configuration file .ngentiq/config.yml from facts found in the project and the user's answers, and offer a note for the instruction file of each child repository.
when_to_use: Load it for a request to set up the project, or when .ngentiq/config.yml is missing or lacks a key this skill writes, and send the registration of lint commands to nq-setup-lint.
argument-hint: "[--dry-run]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-setup

This skill detects the project's name, type, default branch, test command, typecheck command, sub-projects and protected branches. For a new codebase it recommends that `nq-work` fix `warning` findings too. After the user confirms the values it writes them to `.ngentiq/config.yml`. On the user's yes it also writes a note at the top of the instruction file, `CLAUDE.md` or `AGENTS.md`, of each child repository, which tells a person who starts a session there where the plugin is installed. A key it does not write keeps its default, and the skill writes no other file and never replaces an existing `.ngentiq/config.yml`.

**Arguments**: $ARGUMENTS

`--dry-run` prints the detected values and the file text and writes nothing. Without it, the skill writes or edits `.ngentiq/config.yml` and offers the note.

## Prerequisites

1. `$ARGUMENTS` is empty or holds only `--dry-run`. Otherwise stop and print the block below. Print `Verdict: ERROR (bad arguments)` after the `ERROR:` text.

```
ERROR: {the argument} is not a valid argument. Give no argument or --dry-run.

Usage: /nq-setup [--dry-run]

Examples:
  /nq-setup
  /nq-setup --dry-run
```

2. An existing `.ngentiq/config.yml` parses as YAML, and its top level is a mapping. An empty file, or a file that holds only comments, counts as a mapping with no keys. This prerequisite applies when the file exists. Read the file to check it. When it fails, stop and print `ERROR: .ngentiq/config.yml does not parse as a YAML mapping. Fix the file and run the command again. No file changed.` Print `Verdict: ERROR (unreadable configuration)` after the `ERROR:` text.

## Steps

### Step 1: Choose the keys

The skill writes these keys and no other: `project.name`, `project.type`, `project.default_branch`, `project.test_command`, `monorepo.subprojects`, `git.protected_branches`, `verification.fix_severity` and `verification.check_commands`. The checking program in Step 6 requires `project.name` and `project.type`, so these two are the required keys.

`git.protected_branches` lists the branches that the git guard lets no agent push to. With no list, the guard protects `main` and `master` and no other branch, so a project whose main branch has another name needs the list.

`verification.check_commands` lists the check commands of the project. The skill writes one check command to it, with the name `typecheck`.

`verification.fix_severity` is the lowest severity of finding that `nq-work` fixes, `error` or `warning`. With no key, `nq-work` takes `error`. Step 7 of `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/SKILL.md` gives the findings that each value covers. The rule in `detect.md` recommends `warning` for a new codebase, so that `warning` findings are fixed from the first change and do not pile up.

When `.ngentiq/config.yml` does not exist, the run is a new file and the key set is all eight keys.

When the file exists, the run is an edit. The key set is each of the eight keys that the file lacks. A key other than `verification.check_commands` is lacking when it is absent, or when its value is empty, `""` or `[]`. `verification.check_commands` is lacking only when the file holds no check command with the name `typecheck`, whatever other entries the list holds, and the project also declares a typecheck command. To learn whether the project declares one, read `${CLAUDE_SKILL_DIR}/detect.md` in full and apply its rule for `verification.check_commands`. That rule reads files and runs no command. When the rule finds no typecheck command, the key is not lacking and stays out of the key set. When it finds one, keep the value and its source for Step 2. The skill keeps no record of a declined offer, so each later run offers the entry again. Leave `monorepo.subprojects` out of the key set when the file holds a `project.type` other than `monorepo`.

When the key set of an edit is empty, the file is complete. Go to Step 6.

Done when the run is a new file or an edit with a key set, or the run has gone to Step 6 with a complete file.

### Step 2: Detect the values

Read `${CLAUDE_SKILL_DIR}/detect.md` in full. Detect each key of the key set by its rule, and note each value with its source. Note the offered sub-projects when `monorepo.subprojects` is in the key set.

Done when every key of the key set has a value with its source, or has no value.

### Step 3: Build the file text

Read `${CLAUDE_SKILL_DIR}/config-template.yml` in full.

For a new file, the file text is the template with every placeholder replaced by its value and the comment lines left out. Leave out each key that has no value. Write one `subprojects` entry per sub-project, one `protected_branches` entry per protected branch and one `check_commands` entry per check command. Leave out a parent key whose keys are all left out. By this rule, the file text holds no `verification` block when neither `verification.fix_severity` nor `verification.check_commands` has a value.

For an edit, the file text is the lines to add, in the template's shape, for the keys of the key set that have a value.

Inside a double-quoted value, write each `"` as `\"` and each `\` as `\\`.

Done when the file text holds every key of the key set that has a value, and no other key.

### Step 4: Confirm the values

With `--dry-run`, go to Step 7.

When the `AskUserQuestion` tool is not available, write nothing. Go to Step 7 with `Verdict: ERROR (no confirmation)`.

Read `${CLAUDE_SKILL_DIR}/layout.md` in full. Show the table, the offered line and the fix severity line of its layout. Then ask one question with `AskUserQuestion`, "Write these values to .ngentiq/config.yml?", with the options below.

| Option | Action |
|--------|--------|
| Write these values | Go to Step 5. |
| Change a value | Ask the user which key to change, then ask for its new value. Accept only a key of the key set, and ask again for any other key. Ask one key at a time. Apply the value by the rules below, build the file text again by Step 3, and ask this question again. |
| Stop | Write nothing. Go to Step 7 with `Verdict: ERROR (stopped)`. |

A new value follows these rules.

- `project.type` is `monorepo` or `single`. Ask again for any other answer.
- For `monorepo.subprojects`, the user names offered sub-projects or gives folder paths, separated by commas, with spaces trimmed. A given folder takes its name by the rule in `detect.md`. When `project.type` is in the key set and the user did not give it, set `project.type` to `monorepo` for a list with an entry and to `single` for an empty list.
- For `git.protected_branches`, the user gives branch names separated by commas, with spaces trimmed. A `*` in a name matches any run of characters, so `release/*` covers `release/1.0`. Ask again for a name that holds a space.
- `verification.fix_severity` is `error` or `warning`. Ask again for any other answer.
- For `verification.check_commands`, the user gives one command. The entry keeps the name `typecheck`, and the value then shows with the source `given`. Accept only one simple command. Ask again for a command that holds `&&`, `||`, `;`, a pipe (`|`), a substitution (`$(` or a backtick), a single `&` or a line break. In the repeated question, tell the user that a check command is one simple command.
- The answer `none` removes the value of a key that is not a required key. Ask again when the key is a required key. Before `none` removes the value of `git.protected_branches`, tell the user that the git guard protects only `main` and `master` in a project with no list.
- An empty answer to a required key asks again.

Done when the user chose to write or to stop, or the run has gone to Step 7.

### Step 5: Write the file

When the file text is empty, no key of the key set has a value to write. Make no edit and go to Step 6.

For a new file, write the file text to `.ngentiq/config.yml` with the Write tool. The Write tool creates the `.ngentiq/` folder.

For an edit, add the file text to `.ngentiq/config.yml` with the Edit tool. Place each key under `project`, `monorepo` and `git` by the state of the file:

| State of the file | Edit |
|-------------------|------|
| No parent key, such as no `project` | Add the parent key with its new keys at the end of the file. |
| A parent key with keys | Add the new keys after the parent's last key, at the indent of that key. |
| A parent key with no value or `{}` | Replace the empty value with the new keys, one per line under the parent key. |
| The key itself with no value, `""` or `[]` | Replace that value with the new value. |

The table above does not apply to the two keys under `verification`. Place `verification.fix_severity` first, by the state of the file:

| State of the file | Edit |
|-------------------|------|
| No `verification` key | Add `verification:` and the `fix_severity` line under it at the end of the file. |
| `verification` with no value or `{}` | Replace the empty value with the `fix_severity` line, under `verification:`. |
| `verification` with keys and no `fix_severity` | Add the `fix_severity` line directly under the `verification:` line, at the indent of the first key. |
| `fix_severity` with no value or `""` | Replace that value with the new value. |

Then place the new entry of `verification.check_commands` by the state of the file as it now stands:

| State of the file | Edit |
|-------------------|------|
| No `verification` key | Add `verification:`, `check_commands:` and the new entry at the end of the file. |
| `verification` with no value or `{}` | Replace the empty value with `check_commands:` and the new entry, under `verification:`. |
| `verification` without `check_commands` | Add `check_commands:` and the new entry under `verification`. |
| `check_commands` with no value or `[]` | Replace the empty value with the new entry, under `check_commands:`. |
| `check_commands` with entries | Add the new entry after the last entry, at its indent. |

Change no other key, no existing entry and no comment.

When the Write tool or the Edit tool fails, go to Step 7 with `Verdict: ERROR (write failed)` and print the tool's error.

Done when `.ngentiq/config.yml` holds the file text, or Step 5 made no edit, or the run has gone to Step 7.

### Step 6: Check the configuration file

Run exactly this command with one Bash call:

```
node "${CLAUDE_PLUGIN_ROOT}/dist/cli/validate-data.js" .ngentiq/config.yml
```

The program prints `OK <path>`, `INVALID <path>: <where>: <reason>`, or `INVALID <path>: <reason>` for a file that is missing, unreadable or matches no schema. In those lines, `<path>` is the file checked, `<where>` is the key or line at fault and `<reason>` says what is wrong with it. The program exits 0 when the file is valid, 1 when it is invalid and 2 on a usage error.

| What happened | Action |
|---------------|--------|
| Exit 0 with `OK .ngentiq/config.yml` | Go to Step 7 with `Verdict: PASS`. |
| One or more `INVALID` lines | Change nothing. Go to Step 7 with `Verdict: ERROR (invalid configuration)` and print the program's lines. |
| Exit 2, any other result, a denied run, or a program that did not start | Go to Step 7 with `Verdict: ERROR (check not run)` and print the output. The file stays as it is. |

Done when the run has gone to Step 7 with `Verdict: PASS` or `Verdict: ERROR`.

### Step 7: Offer the note to the child repositories

Every run reaches this step, with or without a verdict from an earlier step. A child repository is a folder directly under the project root that holds an entry named `.git`, as a folder or as a file. List the folders directly under the project root and take each child repository. With none, go to Step 8.

Read `${CLAUDE_SKILL_DIR}/child-note.md` in full. The note is the block of that file, with `{install root}` replaced by the full path of the project root. Read the instruction file at the root of each child repository. Use `CLAUDE.md` by default, or use `AGENTS.md` when `CLAUDE.md` does not exist and `AGENTS.md` exists and does not start with `@[CLAUDE.md]`. Take the child's state from the first row that matches.

| Instruction file of the child | State |
|--------------------------|-------|
| It does not exist, or it holds neither marker line of the note | `no note` |
| It holds one marker line and not the other | `one marker` |
| Its lines from the first marker line to the last marker line equal the note | `matches` |
| Any other file, such as one whose note names another folder | `differs` |

Change nothing and go to Step 8 when one of these holds:

- The run has `--dry-run`.
- An earlier step set `Verdict: ERROR`.
- The `AskUserQuestion` tool is not available.
- No child is `no note` or `differs`.

Otherwise ask one question with `AskUserQuestion`, once per run: "Write the ngentiq note at the top of the instruction file in these child repositories?" In the question, name each `no note` child and its target file, `CLAUDE.md` or `AGENTS.md`, as one that gets the note, and each `differs` child as one whose note is replaced. The options are below.

| Option | Action |
|--------|--------|
| Write the note | Write the note to each named child, as the next table sets out. |
| Leave the files as they are | Change nothing. A declined question counts as this option. |

| Child | Write |
|-------|-------|
| `no note`, with no instruction file | Create `CLAUDE.md` with the Write tool. It holds the note and nothing else. The child's state is then `added`. |
| `no note`, with an existing `CLAUDE.md` or `AGENTS.md` | Add the note before the first line of the file with the Edit tool, with one blank line after the note. The child's state is then `added`. |
| `differs` | Replace the lines from the first marker line to the last marker line with the note, with the Edit tool. The child's state is then `replaced`. |

Change no other line of a child's instruction file, and never change the file of a `one marker` child. Its user repairs that note. When the Write tool or the Edit tool fails, the child's state is `write failed`. Commit nothing in a child repository.

The note is guidance and blocks nothing. This step changes no verdict.

Done when every child repository has its state, and each named child is `added`, `replaced` or `write failed` after the first option, or the project has no child repository.

### Step 8: Print the result

Run exactly this command with one Bash call:

```
node "${CLAUDE_PLUGIN_ROOT}/dist/cli/ignore-check.js" tmp/ .claude/worktrees/ plans/
```

The program asks git whether it ignores each folder, and prints one line per folder: `IGNORED`, `NOT-IGNORED` or `UNKNOWN`, then the folder. A folder that git does not ignore is an answer and no failure, so the program exits 0 for all three. `UNKNOWN` means that the project is no git repository.

| Line of the output | Line of the layout that the result holds |
|--------------------|------------------------------------------|
| `NOT-IGNORED tmp/` | The run files line. The work skills write their run files under `tmp/` at the project root. |
| `NOT-IGNORED .claude/worktrees/` | The worktrees line. `nq-orchestrate` makes each agent's git worktree under `.claude/worktrees/` in the folder the session started in. Leave the line out when `worktrees.path` in `.ngentiq/config.yml` names another folder. |
| `NOT-IGNORED plans/` | The plan folders line. `nq-implement` and `nq-work` write each plan folder under `plans/` in the folder the session started in, and no skill commits it. Leave the line out when `plans.commit` in `.ngentiq/config.yml` is `true`, because `nq-work` then commits each plan folder. |

An `IGNORED` line, an `UNKNOWN` line, a denied run or a program that did not start leaves the layout's line out.

Read `${CLAUDE_SKILL_DIR}/layout.md` in full when Step 4 did not read it. Print the result in its layout. Print the verdict line last.

Done when the result is printed in the layout and the verdict line is printed last.

## Verdict

End the output with one line:

```
Verdict: {PASS|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | Step 6 printed `OK`. A dry run that goes from Step 4 to Step 7 passes once it prints the values and the file text. |
| `ERROR` | A prerequisite failed or the check did not end in `OK`. Outside a dry run, a missing confirmation or a failed write also gives `ERROR`. The reason goes in parentheses: `bad arguments`, `unreadable configuration`, `no confirmation`, `stopped`, `write failed`, `invalid configuration` or `check not run`. A failed prerequisite prints this line after its `ERROR:` text. |

## Constraints

- **Two kinds of file change.** Write or edit only `.ngentiq/config.yml` and, on the user's yes in Step 7, the note in the instruction file of a child repository. The run files line, the worktrees line and the plan folders line each offer a line for `.gitignore`, and the user adds it.
- **The note only.** In a child repository, change only the lines of the note in its `CLAUDE.md` or `AGENTS.md`, and commit nothing there.
- **No replacement.** Never write over an existing `.ngentiq/config.yml`. Add only lacking keys of the key set, and keep every other key and comment as it is. Every existing entry of `verification.check_commands` stays as it is.
- **Declared facts only.** Every value comes from a rule in `detect.md` or from the user. Sub-projects are offered and never written without the user's choice.
- **Confirmation first.** Write nothing before the user chooses to write in Step 4, and no note before the user chooses to write it in Step 7.
- **Named git commands only.** Run only the git commands that `detect.md` names and the `ignore-check` program of Step 8. They read and change nothing.
- **The fix severity is a recommendation.** Write `verification.fix_severity` only after the user confirms it in Step 4, like every other value.
- **No detected command runs.** Run neither the test command nor the typecheck command. The skill reads the files that declare them and writes the commands to the file.
- **The push check stays as it is.** Never write `git.push_check`. That switch turns off the git guard's check of pushes, and only the user sets it.
