<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Kinds of work

Every skill that starts an agent reads the sections below. A skill names a kind of work next to each agent it starts, and never a model. The table gives the agent type, the model, the effort and the fallback agent type of each kind.

## Table

| Kind of work | What it covers | Claude Code agent type | Claude Code model | Claude Code effort | Fallback agent type | Antigravity model |
|--------------|----------------|------------------------|-------------------|--------------------|---------------------|-------------------|
| Judgment | Hard technical problems, architecture and planning, open choices no test can settle, taking over work that is stuck | `ngentiq:nq-judgment` | `claude-opus-5-6` | `medium` | `ngentiq:nq-judgment-5-5` | `inherit` |
| Assurance | Final blind validation, security review, audits of work that must not slip | `ngentiq:nq-assurance` | `claude-opus-5-6` | `medium` | `ngentiq:nq-assurance-5-5` | `inherit` |
| Execution | Writing and changing code and tests, work a test or check can verify, area code review, refactors, migrations | `ngentiq:nq-execution` | `claude-opus-5-6` | `medium` | `ngentiq:nq-execution-5-5` | `flash` |
| Authoring | Documentation, changelogs, pull request text, explanations | `ngentiq:nq-authoring` | `claude-opus-5-6` | `medium` | `ngentiq:nq-authoring-5-5` | `flash` |
| Scout | Read-only sweeps across many files. It never writes code | `ngentiq:nq-scout` | `claude-opus-5-6` | `medium` | `ngentiq:nq-scout-5-5` | `flash_lite` |

Every kind runs on Claude Opus 5.6 with the effort `medium`. The model is the full id `claude-opus-5-6`, and not the alias `opus`. The alias is not a pinned version. The Model aliases section says what it resolves to.

Each agent type is a file of this plugin, `agents/nq-{kind}.md`. Its frontmatter names the model and the effort of the row. The `Agent` tool takes a model alias and no full id, so the agent file is what gives the agent `claude-opus-5-6`.

Each fallback agent type is a file of this plugin too, `agents/nq-{kind}-5-5.md`. It has the body and the tool limits of its kind's file, and it runs on `claude-opus-5-5` with the effort `medium`. The section When a model is downgraded or refused says when to start it.

The session's model is the model that the person picked for the session. No row names a model for the session itself.

## Before a spawn

Do this before each subagent call (`Agent` in Claude Code, `invoke_subagent` in Antigravity).

1. Take the row of the kind of work that the skill names next to the spawn.
2. Read `model_selection` in `.ngentiq/config.yml`, as the Override section sets out. A `model` or an `effort` that the file sets for that kind replaces the row's value when the current runtime accepts it.
3. In Claude Code, with no override for that kind, set the `subagent_type` parameter of the `Agent` tool to the row's agent type. Pass no `model` parameter and no `effort` parameter. The agent file gives both.
4. In Claude Code, with an override for that kind, do what the row of the table below says.
5. In Antigravity, pass the model as the `Model` parameter of `invoke_subagent` (`inherit`, `flash`, `flash_lite` or `pro`). Map `session` to `inherit`, and omit `effort` because `invoke_subagent` has no effort parameter.

| The file sets for the kind | The `Agent` call in Claude Code |
|----------------------------|---------------------------------|
| An `effort` | The row's agent type, with the effort as the `effort` parameter |
| A `model` that is an alias | The row's agent type, with the alias as the `model` parameter. A model in the call replaces the model of the agent file |
| The `model` `session` | The agent type `general-purpose`, with no `model` parameter and with the effort of the kind as the `effort` parameter. The agent then runs on the session's own model |

Never pass the alias `opus` to get the row's default. The alias is not a pinned version, and the agent file gives `claude-opus-5-6`.

In Antigravity, start a scout agent with `TypeName: "research"` and an agent of any other kind with `TypeName: "self"`.

The agent file sets the model and the effort of a spawn that passes neither. No hook or check tests that a session starts the row's agent type.

## When a model is downgraded or refused

Read the report of each agent in Claude Code for the two lines below, and act on the one you find.

| The agent's report | What it means | What to do |
|--------------------|---------------|------------|
| Opens with the line `⚠ This agent switched to <model> because its earlier model could not be used.` | The agent finished on a fallback model | Take the result as you take any result. Do not start the agent again. Name the model of that line in your report to the person |
| Ends with `Agent terminated early due to an API error` | A request failed terminally, for example a refused request or a usage limit | Start the same brief once more with the fallback agent type of the row, and say so in your report. Pass the same `model` and `effort` parameters as the first call. With the model `session`, start `general-purpose` again. When that agent ends the same way, record the unit or the check as failed, with the error text, and do not try a third time |

The sources are https://code.claude.com/docs/en/sub-agents, section "API errors in subagents", and https://code.claude.com/docs/en/errors, read on 2026-12-28 with Claude Code 2.1.354.

Claude Code has its own fallback list, the key `fallbackModel` in `settings.json` or the flag `--fallback-model`. It is one list for the whole session, Claude Code applies it to agents, and it holds at most three models (https://code.claude.com/docs/en/model-config). Tell the person that this line in their own `settings.json` makes an agent continue on Opus 5.5 when Opus 5.6 is overloaded or not available:

```json
"fallbackModel": ["claude-opus-5-5"]
```

The plugin writes no settings file. Without that list, the documentation says Claude Code can still switch when the provider refuses the model. It also says that Claude Code re-runs a request that a safety classifier flags on the fallback model of its category, when the person's setting is to switch automatically.

## Override

A project overrides a row in the `model_selection` section of its `.ngentiq/config.yml`. The section holds one optional entry per kind of work: `judgment`, `assurance`, `execution`, `authoring` and `scout`.

```yaml
model_selection:
  execution:
    model: session
  scout:
    effort: low
```

| Key | Value |
|-----|-------|
| `model_selection.{kind}.model` | A model alias that the `Agent` tool takes: `sonnet`, `opus`, `haiku` or `fable`. The name `session` means the session's model |
| `model_selection.{kind}.effort` | `low`, `medium`, `high`, `xhigh` or `max` |

Each key is optional. A missing entry or a missing key keeps the row's default. In the example, execution agents run on the session's model with the effort `medium`, and scout agents run on `claude-opus-5-6` with the effort `low`.

In a run with a target repository, the rule "Configuration comes from both" in the Target repository section of `units.md` in this folder holds for every key, so for `model_selection` too.

## Model aliases

From version 2.1.354, Claude Code resolves the alias `sonnet` to Sonnet 5.6 and the alias `opus` to Opus 5.6 (https://code.claude.com/docs/en/model-config, version history). In an agent, an alias of the same family as the main conversation's model runs on the main conversation's version (https://code.claude.com/docs/en/sub-agents). So `model: sonnet` gives Sonnet 5.6 on that version, unless the main conversation runs another Sonnet version.

The `Agent` tool takes an alias and no full id, so the plugin cannot name Sonnet 5.5 for a rerun. Tell a person who wants Sonnet 5.5 as the fallback of a `sonnet` row to add `claude-sonnet-5-5` to `fallbackModel`, or to pin the alias with the environment variable `ANTHROPIC_DEFAULT_SONNET_MODEL`.

## Roles

| Role | Kind of work |
|------|--------------|
| Validator | Assurance |
| Implementer | Execution |
| Author | Authoring |
| Planner | Judgment |
| Scout | Scout |

The author row and the planner row name what the work produces. Prose that a person reads from start to end is authoring. A decision that no test can settle is judgment.

The brief of a role that only reads, such as a validator or a scout, says in one sentence that the agent changes no file except its results file. That sentence is guidance. The scout agent types have no tool that edits or writes a file. Every other agent type keeps every tool.
