<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# ngentiq runtime guide for Antigravity

The `nq-*` skills in this plugin are written to run in both Claude Code and Antigravity. When you run in Antigravity, apply the mappings below whenever a skill names a Claude Code variable, tool, or model.

## Paths

Antigravity does not expand Claude Code path variables inside skill markdown. Resolve them from the path of the `SKILL.md` file you read:

- `${CLAUDE_SKILL_DIR}` is the directory that holds the active `SKILL.md` file.
- `${CLAUDE_PLUGIN_ROOT}` is the plugin root directory, two levels above `skills/<name>/SKILL.md` (the parent of `skills/`).
- Ignore the `allowed-tools` line in skill frontmatter. It is a Claude Code permission declaration.

## Tools

Map Claude Code tool names in skill steps to their Antigravity equivalents:

| Claude Code | Antigravity |
|---|---|
| `Bash` | `run_command` |
| `AskUserQuestion` | `ask_question` |
| `Agent` (general-purpose) | `invoke_subagent` with `TypeName: "self"` |
| `Agent` (`Explore`) | `invoke_subagent` with `TypeName: "research"` |
| `Skill` (`ngentiq:nq-*`) | Read `${CLAUDE_PLUGIN_ROOT}/skills/<name>/SKILL.md` in full and follow its steps |
| `Read`, `Write`, `Edit` | `read_file`, `write_file`, `edit_file` |

## Models

When a skill references `skills/nq-work/models.md`, use the Antigravity model column there:

| Kind of work | `invoke_subagent` `Model` |
|---|---|
| Judgment | `inherit` |
| Assurance | `inherit` |
| Execution | `flash` |
| Authoring | `flash` |
| Scout | `flash_lite` |

If `.ngentiq/config.yml` sets `model_selection.<kind>.model` to a value that `invoke_subagent` accepts (`inherit`, `flash`, `flash_lite`, `pro`) or to `session` (which maps to `inherit`), use that override. Omit Claude Code's `effort` parameter because `invoke_subagent` has no effort parameter.

## Project instructions

When a skill instructs you to read or check `CLAUDE.md`, check `AGENTS.md` in the same folder if it exists.

## Using the skills

Always use the installed `nq-*` skills whenever a task matches one, instead of running raw git, GitHub CLI, review, test, or planning commands directly. Read the matching `${CLAUDE_PLUGIN_ROOT}/skills/<name>/SKILL.md` in full and follow its steps:

- Writing or opening a pull request: run `nq-generate-pr` first, then `nq-open-pr` (with `--update-text` when updating an open pull request's text). Never bypass them with raw `gh pr create`.
- Reporting what is done, open, or waiting: run `nq-check-state` first.
- Scanning for secrets, checking commits, reviewing code, validating a change, or running a multi-step build: use `nq-scan-secrets`, `nq-enforce-commit`, `nq-review-code`, `nq-validate`, `nq-work`, `nq-implement`, and `nq-build`.
- Any other task whose purpose matches a skill in `${CLAUDE_PLUGIN_ROOT}/skills/`: load that skill and follow it.
