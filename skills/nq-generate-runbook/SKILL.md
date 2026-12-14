---
name: nq-generate-runbook
description: Write an operational runbook for a named component or process to the project's runbooks folder, grounded in the code and its configuration.
disable-model-invocation: true
argument-hint: "<component or process name>"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-generate-runbook

This skill takes the name of a component or process and writes one operational runbook to `runbooks/{slug}.md` in the project. The runbook holds a fixed set of sections, and each fact in it comes from the code, its configuration or the user. The skill changes no code and never overwrites a runbook without the user's answer.

**Arguments**: $ARGUMENTS

The argument is the name of the component or process. Below, `{component}` stands for that name exactly as the user typed it.

## Prerequisites

1. A component or process name is given as the argument. Otherwise stop and print:

```
ERROR: No component or process name given.

Usage: /nq-generate-runbook <component or process name>

Examples:
  /nq-generate-runbook payment worker
  /nq-generate-runbook database failover
  /nq-generate-runbook release deployment
```

## Steps

### Step 1: Read the project context

Read `CLAUDE.md` and `README.md` at the project root when they exist. Read each architecture, deployment or operations document that one of those files names. These documents give the component boundaries and the operating practice that the runbook follows. A missing file leaves its part of the context empty and stops nothing.

Done when each of these files that exists is read.

### Step 2: Find the component in the project

Search the file names and the file text of the project for `{component}` and for each word of it. Search source code, configuration, scripts, deployment files and documents. Skip each folder that git ignores.

When the matches belong to one component or process, record its files and go to Step 3.

When the matches belong to several distinct components, ask the user with `AskUserQuestion` to choose one for the runbook. List each candidate with its main path. Record the files of the chosen candidate. When the user gives no answer, stop and print `ERROR: The name {component} matches several components, and none was chosen.`

When nothing matches, ask the user with `AskUserQuestion` for the files or folder of `{component}`. Offer a second answer that confirms `{component}` as a process with no code of its own. Given paths become the files to read. A confirmed process leaves the files to read empty, and the runbook draws on the documents from Step 1 and the user's answers. When the user gives no answer, stop and print `ERROR: Nothing in the project matches {component}.`

Done when the component has a list of files to read or is a confirmed process with no code, or when the run has stopped.

### Step 3: Analyze the component

Find these facts about the component:

- the files of the component and the role of each file
- the configuration it needs, as the names of variables, keys and files
- the services, databases, queues and APIs it depends on
- the commands that start it, stop it, deploy it and check its health
- its failure modes, such as error messages, retries, timeouts and health checks

Do the analysis yourself when it fits in a handful of tool calls. Otherwise spawn `Explore` agents with the `Agent` tool, in parallel, at most three and one per area below. Each agent's kind of work is scout. Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/models.md` and pass the model and the effort that it gives for that kind. Spawn an agent only for an area that the component has.

| Area | What the agent looks for |
|------|--------------------------|
| Structure and configuration | Source files, configuration files, environment variables and build or start scripts of the component |
| Dependencies | The services, databases, queues and APIs that the component calls, with the failure handling around each call |
| Existing documents | README files, comments and documents that describe how to run, deploy or repair the component |

Give each agent this prompt. `{area}` and `{what the agent looks for}` come from the agent's row of the table, and `{files to read}` is the list from Step 2.

```
Explore this repository for one area of a component that a runbook
will cover. Read files and change nothing.

Component: {component}
Files: {files to read}
Area: {area}
Look for: {what the agent looks for}

Report each finding with the path of the file that holds it. Cover the
files and their roles, the configuration names and the dependencies.
Cover the commands that start, stop, deploy and check the component.
Cover its failure modes.

End with one line that says COMPLETE, FAILED, BLOCKED or NEED-INPUT.
```

A last line other than COMPLETE counts as a failed agent, and so does a missing last line. Analyze the area of each failed agent yourself.

Done when each fact above has findings or is recorded as a gap.

### Step 4: Verify every name in the runbook

List every file, command, flag, variable, configuration key and endpoint that the runbook will name. Confirm each name on disk with a read or a text search, and note the `path:line` of the read. An agent's finding from Step 3 is not a read.

Label a name `HYPOTHESIS` when no read confirms it, in the form `HYPOTHESIS: {name} ({file whose read settles the name})`.

Find each fact that the runbook needs from outside the project, such as the contacts, the escalation path, a service-level target or an access grant held outside the project. A contact that a project file names, such as a code owners file, counts as supplied. Record each missing fact in the form `NEEDS INPUT: {what the user must supply}`.

Done when every name has a `path:line` or the `HYPOTHESIS` label, and every missing fact has a `NEEDS INPUT` line.

### Step 5: Choose the runbook path

Make the slug `{slug}` from `{component}`. Lowercase the name. Replace each character other than a letter or digit with a hyphen. Collapse repeated hyphens, and trim hyphens from both ends. Cut the slug to at most 40 characters at the last whole word. When the result is empty, the slug is `runbook`.

List the files that match `runbooks/{slug}.md` to check for it. A missing `runbooks/` folder needs no action, because the Write tool creates it in Step 6.

When `runbooks/{slug}.md` exists, ask the user with `AskUserQuestion` whether to overwrite it or keep it. An answer to overwrite sends the run to Step 6. An answer to keep it stops the run, and the skill prints `Kept runbooks/{slug}.md unchanged.` When the user gives no answer, stop and print `ERROR: runbooks/{slug}.md exists and was not overwritten.`

Done when `runbooks/{slug}.md` is free or chosen for overwrite, or when the run has stopped.

### Step 6: Write the runbook

Read `${CLAUDE_SKILL_DIR}/runbook-template.md` in full. Write the runbook to `runbooks/{slug}.md` in the layout of `runbook-template.md`. Fill it with the findings from Step 3 and the labels and `NEEDS INPUT` lines from Step 4. Write each secret value as the name of the variable or file that holds the value.

Done when `runbooks/{slug}.md` exists with every section of `runbook-template.md`.

### Step 7: Print the result

Print this block. Print the replaced line only when the user chose to overwrite in Step 5.

```
## Runbook written

- Runbook: runbooks/{slug}.md
- Replaced: the earlier runbooks/{slug}.md
- Procedures: {count}
- Troubleshooting rows: {count}
- Rollback scenarios: {count}
- Hypotheses: {count}
- Needs input: {count}
```

Done when the block is printed.

## Constraints

- **Runbook only.** Change no source file, test or configuration. The one file that the skill writes is `runbooks/{slug}.md`.
- **Facts from the code.** Each procedure, command and failure mode in the runbook comes from what the project holds at the time of the run, with a `path:line` in the Step 4 notes (never in the runbook file) or the `HYPOTHESIS` label for each name. A fact the project cannot supply appears as a `NEEDS INPUT` line and is never invented.
- **No overwrite without an answer.** The skill replaces an existing runbook only after the user chooses to overwrite it.
- **No secret values.** The runbook names the variable or file that holds a secret and never the secret itself.
- **No attribution.** The runbook names no tool that wrote it.
- **Stop after the runbook.** End the run after Step 7, and offer no further work.
