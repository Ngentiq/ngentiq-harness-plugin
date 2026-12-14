<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Changelog

Each version of the plugin `ngentiq` has one section.

## 0.1.0-rc.3

The first public version, under the Apache License 2.0. It is a release candidate of 0.1.0.

- The plugin has skills that plan, build, review and commit work in a project. Each skill is a command in a Claude Code session, such as `/ngentiq:nq-work`.
- One hook, the git guard, blocks git commands that destroy local work and pushes to protected branches.
- The copy holds the compiled programs and the two libraries they import, `yaml` and `zod`, so it runs with no install step. It needs Node.js 20 or later.
- This repository is a marketplace with this one plugin, and you install the plugin from it in Claude Code.
- `LICENSE` is the Apache License 2.0, `NOTICE` names Ngentiq LLC as the copyright holder, and `THIRD-PARTY-NOTICES.md` lists the two libraries.
