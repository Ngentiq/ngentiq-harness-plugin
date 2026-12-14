---
name: nq-onboard
description: Read the codebase one area at a time and write one standards document per area that records what the code does today, with a file:line reference for every rule.
when_to_use: Load it to onboard a project or to record the standards of one area such as coding, testing, architecture or API, and use nq-review-code to review a change against standards that already exist.
argument-hint: "[area ...] [--replace]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-onboard

This skill reads the project area by area and writes one standards document for each area that applies. Each document records what the code does today, with a `file:line` reference for every rule. The skill changes no configuration file and no source file, and it writes no report file.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `area` | An area name from the Area column of `${CLAUDE_SKILL_DIR}/areas.md`, such as `testing`. Several areas may be given. A named area runs whatever its configuration key says. With no area, every area that applies runs. |
| `--replace` | Write over an existing output file. By default an existing output file is kept. |

## Prerequisites

1. Each argument is `--replace` or an area name from `${CLAUDE_SKILL_DIR}/areas.md`. Otherwise stop and print the block below. Print `Verdict: ERROR (bad arguments)` after the `ERROR:` text.

```
ERROR: {the argument} is not an area or a flag. The areas are coding, testing, architecture, api, database, style_guide, cicd, environment, deployment and observability.

Usage: /nq-onboard [area ...] [--replace]

Examples:
  /nq-onboard
  /nq-onboard architecture
  /nq-onboard testing api --replace
```

## Steps

### Step 1: Read the areas and the configuration

Read `${CLAUDE_SKILL_DIR}/areas.md` in full. Read `.ngentiq/config.yml` at the project root when it exists. Take each area's key from that file, and use the area's default from `areas.md` for a key the file lacks. Record `analysis.exclude_paths` from the file as the exclude paths. With no such key or no such file, the exclude paths are empty.

A `.ngentiq/config.yml` that is not valid YAML ends the run. Print `ERROR: .ngentiq/config.yml could not be read.` and then `Verdict: ERROR (bad configuration)`.

Done when each area has its key value, and the exclude paths are recorded, or the run has ended with an `ERROR` verdict.

### Step 2: Choose the candidate areas

With one or more areas in the arguments, the candidates are the named areas. Without an area, the candidates depend on `.ngentiq/config.yml`:

| Configuration | Candidates |
|---------------|------------|
| The file exists | Each area whose key is true |
| The file does not exist | Every area in `areas.md` |

Give each area that is not a candidate the state `off`.

Done when every area is a candidate or has the state `off`.

### Step 3: Look for each candidate's evidence

For each candidate, list the files that match the evidence in `areas.md`, and search file contents where the evidence names a kind of code, such as a router module. Use `git ls-files` in a git repository, so that ignored files stay out. Leave out every file under an exclude path. Record up to ten evidence files per candidate.

Give each candidate with no evidence file the state `no evidence`. Such an area writes no file.

Done when every candidate has its evidence files recorded or has the state `no evidence`.

### Step 4: Keep the existing output files

For each candidate with evidence, check whether its output file from `areas.md` exists. Without `--replace`, give each candidate whose output file exists the state `kept`. With `--replace`, every candidate with evidence runs.

Done when every candidate with evidence runs or has the state `kept`.

### Step 5: Spawn one agent per area

Read `${CLAUDE_SKILL_DIR}/prompts.md` in full. Spawn one general-purpose agent per running area, with one `Agent` call each. Each agent's kind of work is authoring. Read `${CLAUDE_PLUGIN_ROOT}/skills/nq-work/models.md` and pass the model and the effort that it gives for that kind. Give each agent the area prompt from `prompts.md`, filled in for its own area. Run at most five agents at once. Start each queued area when a running agent ends.

Each agent writes only its own output file. Claude Code may ask the user to approve each agent's write of its output file.

Give each area whose agent ends with FAILED, BLOCKED, NEED-INPUT or no report the state `failed`. Do not answer, resume or run that agent again.

Done when every agent has reported or ended.

### Step 6: Check each output file

Read the output file of each area whose agent reported COMPLETE. Give the area the state `written` when the file exists and holds at least one `file:line` reference. Give it the state `failed` otherwise. Do not run its agent again.

Done when every area that ran has the state `written` or `failed`.

### Step 7: Print the results

Print the results in this layout, with one row per area in the order of `areas.md`:

```
Onboarding results

| Area | State | Output file |
|------|-------|-------------|
| {area} | {state} | {output file} |

{next line}
```

`{state}` is `written`, `kept`, `failed`, `no evidence` or `off`. `{output file}` is the area's output file from `areas.md`. `{next line}` comes from the first row of this table that holds:

| Condition | Next line |
|-----------|-----------|
| One or more areas are `failed` | `Next: /nq-onboard {each failed area} --replace` |
| One or more areas are `written` | `Name each written file in CLAUDE.md, because the review skills read the standards files that CLAUDE.md names. Next: /nq-review-code` |
| One or more areas are `kept` | `Next: /nq-onboard {each kept area} --replace` |
| None of the above | `Next: none` |

`{each failed area}` and `{each kept area}` are the names of the areas with that state, separated by spaces.

Print the verdict line last.

Done when the table, the next line and the verdict line are printed.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | No area has the state `failed`. |
| `FAIL` | One or more areas have the state `failed`. The count goes in parentheses, such as `FAIL (2 failed)`. |
| `ERROR` | The cause is a failed prerequisite or an unreadable `.ngentiq/config.yml`. The reason goes in parentheses: `bad arguments` or `bad configuration`. A failed prerequisite prints this line after its `ERROR:` text. Step 1 prints this line after its own `ERROR:` text. |

## Constraints

- **Agents write the documents.** Each agent writes only its own output file. The skill writes no document content and no report file.
- **No change to the project.** The skill and its agents change no configuration file and no source file.
- **Evidence for every rule.** Each document states only what its agent found, with a `file:line` reference for each entry. A practice the code follows unevenly is marked mixed, and no rule is invented.
- **Exclude paths stay unread.** Neither the skill nor an agent reads a file under a path in `analysis.exclude_paths`.
- **One run per agent.** An agent that fails or writes no file is reported as `failed` and is not run again.
