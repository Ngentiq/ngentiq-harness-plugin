<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->
<!-- The notice above belongs to this template file. Leave it out of every file written from it. -->

# Record template

Write the record in the layout below. Replace each placeholder in braces with its value. Leave out a section marked optional when the decision gives it no content. Drop the word `(optional)` from each heading that stays.

````markdown
---
title: "ADR-{NNN}: {decision title}"
date: {YYYY-MM-DD}
status: Proposed
supersedes: ADR-{MMM}
---

# ADR-{NNN}: {decision title}

## Status

Proposed

Supersedes ADR-{MMM}.

## Context

{The problem, need or pressure behind the decision, in two to five paragraphs. Name the parts of the code and the project documents that bear on the decision, by path.}

## Decision

{What the project will do, in one to three paragraphs. Where it helps the reader, describe the build at the level of modules and boundaries.}

## Consequences

### Positive

- {A gain that follows from the decision.}

### Negative

- {A cost or trade-off that follows from the decision.}

### Neutral (optional)

- {A change that is neither gain nor cost, or follow-on work for the decision.}

## Alternatives considered

### {alternative name}

{What the alternative is, and why the project did not choose it.}

## References (optional)

- {A project document, a source file or an earlier record that bears on the decision, by path.}
````

## Values

| Placeholder | Value |
|-------------|-------|
| `{NNN}` | The number of the new record from Step 6 |
| `{decision title}` | The decision title from Step 6 |
| `{YYYY-MM-DD}` | Today's date, such as `2026-11-29` |
| `{MMM}` | The number of the record that the new record supersedes, from Step 1 |

A record that supersedes no earlier record leaves out the `supersedes` frontmatter line and the `Supersedes ADR-{MMM}.` line.

Write one section under `Alternatives considered` for each alternative from Step 4.
