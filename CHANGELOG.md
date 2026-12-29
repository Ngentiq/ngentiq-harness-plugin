<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Changelog

Each version of the plugin `ngentiq` has one section.

## 0.1.0-rc.8

- Every kind of work runs on Claude Opus 5.6, `claude-opus-5-6`, with the effort `medium`. Until this change every kind ran on `claude-opus-5-5`.
- Five new agent files, `agents/nq-{kind}-5-5.md`, are the fallback agent types on `claude-opus-5-5` with the effort `medium`. Each has the body and the tool limits of its kind's file. When an agent ends with `Agent terminated early due to an API error`, the session starts the same brief once more with the fallback agent type of the row. When that agent ends the same way, the session records the unit or the check as failed.
- When an agent's report says that the agent switched to another model, the session takes the result and names that model in its report.
- `"fallbackModel": ["claude-opus-5-5"]` in your own `settings.json` makes an agent continue on Opus 5.5 when Opus 5.6 is overloaded or not available. The plugin writes no settings file.
- Claude Code resolves the alias `sonnet` to Sonnet 5.6 from version 2.1.354. To get Sonnet 5.5 as the fallback of a `sonnet` row, add `claude-sonnet-5-5` to `fallbackModel` or set `ANTHROPIC_DEFAULT_SONNET_MODEL`.

## 0.1.0-rc.7

- Every kind of work runs on Claude Opus 5.5, `claude-opus-5-5`, with the effort `medium`. The plugin ships five agent files in the new folder `agents/`, one per kind: `nq-judgment`, `nq-assurance`, `nq-execution`, `nq-authoring` and `nq-scout`. Each names the model by its full id and the effort. A skill starts the agent type of the kind, such as `ngentiq:nq-execution`, and passes no model. No row uses the alias `opus`, because Claude Code resolves that alias to the Opus version it picks. The scout agent type has no tool that edits or writes a file. `model_selection` in `.ngentiq/config.yml` still overrides a row.
- Three new skills, written from files of `mattpocock/skills` under the MIT License. `THIRD-PARTY-NOTICES.md` names them, and the license text is in `skills/LICENSE-mattpocock-skills`.
  - `nq-brief` writes the brief that starts a thread, an agent or a delegate, or that an issue carries for an agent. A brief names one place for the work, carries four cleanup criteria and a rules block, and says where the final report goes.
  - `nq-hand-over` writes a hand-over file under `tmp/hand-over/`, so that a fresh session continues unfinished work.
  - `nq-agent-writing` applies the rules for a document that an agent reads.
- `nq-work` creates its work branch on `main`, `master` or another protected branch and asks nothing. Until this change it asked whether to create the branch or to stop.
- `nq-open-pr` asks no question when the user already ordered the push of the branch and its pull request in the conversation, and the run matches that order.
- `nq-work` runs each check that the user ordered for the run, such as a review by a second model, before the checkpoint question, and its report has an Ordered checks table.
- `nq-orchestrate` runs the project's commands once for a batch of merges.
- A new program, `dist/cli/run-command.js`, runs one configured command, writes its output to a log file under `tmp/nq-commands/`, and prints the last 40 lines for a failed command only.
- A check command in `.ngentiq/config.yml` takes a new key, `paths`. A run skips the command when no changed file lies under them.
- A unit agent that needs a path outside its fence reports NEED-INPUT with each path, and `nq-orchestrate` adds the paths and lets the same agent finish when no other running unit holds them.
- The Planning rules have a new rule on what a fence holds.

## 0.1.0-rc.6

- Added `install.mjs` at the repository root for one-command installation into Antigravity, Codex, and Grok Build (Cursor).

## 0.1.0-rc.5

- The plugin now supports Codex and Grok Build (Cursor) alongside Claude Code and Antigravity. The package includes `.codex-plugin/plugin.json`, `.cursor-plugin/plugin.json`, and `hooks/cursor-git-guard.mjs`.
- `git-guard` supports Cursor `beforeShellExecution` hooks through `hooks/cursor-git-guard.mjs`, and `rules/AGENTS.md` maps Claude Code tools and path variables for Antigravity, Codex, and Grok Build (Cursor). `README.md` documents Codex and Grok Build install steps.

## 0.1.0-rc.4

- The plugin now supports Antigravity alongside Claude Code. The package includes `plugin.json`, `hooks.json`, `hooks/antigravity-git-guard.mjs` and `rules/AGENTS.md`, and `README.md` documents how to install the plugin in Antigravity. `rules/AGENTS.md` directs Antigravity sessions to load and follow matching `nq-*` skills instead of running raw commands. `nq-setup` supports `AGENTS.md` in child repositories, `nq-list-capabilities` lists `.agents/skills/*/SKILL.md` alongside `.claude/skills/*/SKILL.md`, and `nq-create-skill` writes to `.agents/skills/` when `.claude/` is absent and `.agents/` exists.
- `nq-implement` skips a second `nq-review-prd` pass when a PRD already has status `Approved` or `In Progress`, and records your rulings on PRD open questions under `# Ask 1` in `handoff.md` in both single-repository and multi-repository runs.
- `nq-generate-pr` prints `{root}/tmp/pr/{date}-{slug}.md` when run with `--repo`, and uses that path in its write error message.

## 0.1.0-rc.3

The first public version, under the Apache License 2.0. It is a release candidate of 0.1.0.

- The plugin has skills that plan, build, review and commit work in a project. Each skill is a command in a Claude Code session, such as `/ngentiq:nq-work`.
- One hook, the git guard, blocks git commands that destroy local work and pushes to protected branches.
- The copy holds the compiled programs and the two libraries they import, `yaml` and `zod`, so it runs with no install step. It needs Node.js 20 or later.
- This repository is a marketplace with this one plugin, and you install the plugin from it in Claude Code.
- `LICENSE` is the Apache License 2.0, `NOTICE` names Ngentiq LLC as the copyright holder, and `THIRD-PARTY-NOTICES.md` lists the two libraries.
