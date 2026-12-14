<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->
<!-- The notice above belongs to this template file. Leave it out of every file written from it. -->

# Runbook template

Write the runbook in the layout below. Replace each placeholder in braces with its value. Every runbook keeps every section. A section that the project gives no content holds one `NEEDS INPUT` line.

````markdown
---
title: "Runbook: {component}"
date: {YYYY-MM-DD}
component: "{component}"
tags: [runbook]
---

# Runbook: {component}

## Overview

{Two to four sentences on what the component does, its place in the system and when an operator opens this runbook.}

## Prerequisites

| Prerequisite | Details |
|--------------|---------|
| {access, tool, credential or knowledge} | {the detail, with the name of the variable or file that holds any secret} |

## Procedures

### {procedure name}

When to use: {the situation that calls for the procedure}

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | {action} | {what the operator sees} |

## Troubleshooting

| Symptom | Likely cause | Resolution |
|---------|--------------|------------|
| {what the operator observes} | {cause} | {the steps that fix it} |

## Rollback

### {rollback scenario}

Trigger: {what shows that a rollback is needed}

| Step | Action | Verification |
|------|--------|--------------|
| 1 | {action} | {how the operator confirms the step worked} |

## Contacts

| Role | Contact | Responsibility |
|------|---------|----------------|
| {role} | {team or person} | {what the contact handles} |
````

## Values

| Placeholder | Value |
|-------------|-------|
| `{component}` | The name of the component or process, exactly as the user typed it |
| `{YYYY-MM-DD}` | Today's date, such as `2026-11-29` |

Write one procedure for each operation that the component supports, such as start, stop, deploy, scale, change configuration, check health or read logs. Write one rollback scenario for each procedure that changes state.

A name that no read confirmed appears in the form `HYPOTHESIS: {name} ({file whose read settles the name})`. A fact that the project cannot supply appears in the form `NEEDS INPUT: {what the user must supply}`. Contacts appear as `NEEDS INPUT` lines unless a project file names them.
