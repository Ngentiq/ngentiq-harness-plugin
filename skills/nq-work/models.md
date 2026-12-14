<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Kinds of work

Every skill that starts an agent reads the sections below. A skill names a kind of work next to each agent it starts, and never a model. The table gives the model and the effort of each kind.

## Table

| Kind of work | What it covers | Model | Effort |
|--------------|----------------|-------|--------|
| Judgment | Hard technical problems, architecture and planning, open choices no test can settle, taking over work that is stuck | The session's model | `high` |
| Assurance | Final blind validation, security review, audits of work that must not slip | The session's model | `high` |
| Execution | Writing and changing code and tests, work a test or check can verify, area code review, refactors, migrations | `sonnet` | `high` |
| Authoring | Documentation, changelogs, pull request text, explanations | `sonnet` | `medium` |
| Scout | Read-only sweeps across many files. It never writes code | `haiku` | `medium` |

The session's model is the model that the person picked for the session. No row names a model for the session itself.

## Before a spawn

Do this before each `Agent` call.

1. Take the row of the kind of work that the skill names next to the spawn.
2. Read `model_selection` in `.ngentiq/config.yml`, as the Override section sets out. A `model` or an `effort` that the file sets for that kind replaces the row's value.
3. Pass the model as the `model` parameter of the `Agent` tool, and the effort as its `effort` parameter. For the session's model, pass no `model` parameter. The agent then runs on the session's own model.

The kind of work changes nothing else about the spawn. A spawn that names an agent type, such as `Explore`, keeps that type.

The session applies the table itself. No program resolves a row, and no hook or check enforces one.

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
| `model_selection.{kind}.model` | A model name that the `Agent` tool takes, such as `sonnet` or `haiku`. The name `session` means the session's model |
| `model_selection.{kind}.effort` | `low`, `medium`, `high`, `xhigh` or `max` |

Each key is optional. A missing entry or a missing key keeps the row's default. In the example, execution agents run on the session's model with the effort `high`, and scout agents run on `haiku` with the effort `low`.

In a run with a target repository, the rule "Configuration comes from both" in the Target repository section of `units.md` in this folder holds for every key, so for `model_selection` too.

## Roles

| Role | Kind of work |
|------|--------------|
| Validator | Assurance |
| Implementer | Execution |
| Author | Authoring |
| Planner | Judgment |
| Scout | Scout |

The author row and the planner row name what the work produces. Prose that a person reads from start to end is authoring. A decision that no test can settle is judgment.

The brief of a role that only reads, such as a validator or a scout, says in one sentence that the agent changes no file except its results file. That sentence is guidance, and it takes no tool away from the agent.
