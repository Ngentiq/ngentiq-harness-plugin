<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# ngentiq runtime guide for Antigravity, Codex, and Grok Build (Cursor)

The `nq-*` skills in this plugin are written to run in Claude Code, Antigravity, Codex, and Grok Build (Cursor). When you run outside Claude Code, apply the mappings below whenever a skill names a Claude Code variable, tool, or model.

## Paths

Antigravity, Codex, and Grok Build (Cursor) do not expand Claude Code path variables inside skill markdown. Resolve them from the path of the `SKILL.md` file you read:

- `${CLAUDE_SKILL_DIR}` is the directory that holds the active `SKILL.md` file.
- `${CLAUDE_PLUGIN_ROOT}` is the plugin root directory, two levels above `skills/<name>/SKILL.md` (the parent of `skills/`). When a skill is loaded through a symlink (for example under `.agents/skills/` or `.cursor/skills/`), resolve `${CLAUDE_PLUGIN_ROOT}` from the symlink target's real path so it points to the plugin directory holding `plugin.json` and `dist/`.
- Ignore the `allowed-tools` line in skill frontmatter. It is a Claude Code permission declaration.

## Tools

Map Claude Code tool names in skill steps to your runtime's equivalents:

| Claude Code | Antigravity | Codex | Grok Build (Cursor) |
|---|---|---|---|
| `Bash` | `run_command` | `exec_command` | `Shell` |
| `AskUserQuestion` | `ask_question` | `request_user_input_async` (or ask in chat) | Ask in chat |
| `Agent` for a kind of work other than scout, with an agent type such as `ngentiq:nq-execution` | `invoke_subagent` with `TypeName: "self"` | `collaboration.spawn_agent` | `Task` (`generalPurpose`) |
| `Agent` for scout work, with the agent type `ngentiq:nq-scout` | `invoke_subagent` with `TypeName: "research"` | `collaboration.spawn_agent` (read-only prompt) | `Task` (`explore`) |
| `SendMessage` to an agent by its name | `send_message` with the agent's `conversationId`. Pass the name that the skill gives the agent in `Role` when you start it | Start a new agent, as the skill sets out for a session without the tool | Start a new agent, as the skill sets out for a session without the tool |
| `Skill` (`ngentiq:nq-*`) | Read `${CLAUDE_PLUGIN_ROOT}/skills/<name>/SKILL.md` in full and follow its steps | Read `${CLAUDE_PLUGIN_ROOT}/skills/<name>/SKILL.md` in full and follow its steps | Read `${CLAUDE_PLUGIN_ROOT}/skills/<name>/SKILL.md` in full and follow its steps |
| `Read`, `Write`, `Edit` | `read_file`, `write_file`, `edit_file` | `exec_command` / `apply_patch` | `Read`, `Write`, `StrReplace` |

## Models

When a skill references `skills/nq-work/models.md`, use the Antigravity model column there. The agent types, the fallback agent types and the models `claude-opus-5-6` and `claude-opus-5-5` of that file are for Claude Code only:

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
