<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->
<!-- The notice above belongs to this template file. Leave it out of every file written from it. -->

# Plan template

Write `plan.md` in the layout below. Replace each placeholder in braces with its value. Leave out a section marked optional when the feature gives it no content. Drop the word `(optional)` from each heading that stays.

````markdown
# Feature plan: {feature title}

Date: {YYYY-MM-DD}

## Overview

{Two to four sentences on what the feature does and why the project needs it.}

## Requirements

| # | Requirement | Type | Priority |
|---|-------------|------|----------|
| R1 | {requirement} | {functional, non-functional or constraint} | {must-have, should-have or nice-to-have} |

## Impact analysis

### Affected files

| Area | File | Change |
|------|------|--------|
| {area} | {path} | {create, modify or delete} |

### Affected code

| Changed file | Affected code | Effect |
|--------------|---------------|--------|
| {path} | {caller, importer or test, as path:line} | {what the change breaks or must update} |

### Boundaries

{Each layer boundary that the feature crosses and each new dependency, from the project's architecture documents when they exist.}

### Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| {risk} | {low, medium or high} | {low, medium or high} | {mitigation} |

## Build steps

| Step | Action | Files | Depends on |
|------|--------|-------|------------|
| 1 | {action} | {paths} | none |
| 2 | {action} | {paths} | step 1 |

Verified against:

- Step 1: {path:line for each name that the step uses}
- Step 2: {path:line}; HYPOTHESIS: {name} ({file whose read settles the name})

## Test plan

### Unit tests

| Test | Target | Scenario |
|------|--------|----------|
| {test} | {path} | {behaviour under test} |

### Integration tests (optional)

| Test | Parts | Scenario |
|------|-------|----------|
| {test} | {parts of the system} | {behaviour under test} |

## Data model changes (optional)

| Table or collection | Change | Detail |
|---------------------|--------|--------|
| {table} | {add column, create table or add index} | {detail} |

## API changes (optional)

| Method | Endpoint | Change | Detail |
|--------|----------|--------|--------|
| {method} | {endpoint} | {new or modify} | {detail} |

## Open questions (optional)

- {An open point from Step 1 or a gap from Step 3.}
````

## Values

| Placeholder | Value |
|-------------|-------|
| `{feature title}` | The feature title from Step 6 |
| `{YYYY-MM-DD}` | Today's date, such as `2026-11-29` |
| `{path:line}` | The file and line that Step 5 read |

Group the build steps under `### Phase N: {phase name}` headings only for a feature with more than ten build steps. Each phase keeps its own steps table and its own verified list.

The integration tests section belongs in a plan for a feature with several parts or a network dependency. The data model section belongs in a plan for a schema change. The API section belongs in a plan for an endpoint change.
