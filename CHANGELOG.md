<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Changelog

Each version of the plugin `ngentiq` has one section.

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
