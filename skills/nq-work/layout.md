<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Report layout

Step 10 fills this layout from the unit files, the hand-off file and the commands of this run. Leave out a table that has no row. Write `none` for an empty line.

```markdown
## Work report: {plan folder, or the ask}

Branch: {work branch}
Commits: {base-id}..{head-id}

### Ask

{The ask and its clarifications, or each `# Ask` section of the hand-off file. With a PRD as the source, the PRD file path.}

### Units

| Unit | Title | State | Commit |
|------|-------|-------|--------|
| {T-NNN, or "ask"} | {title} | {pending, done, failed or skipped} | {commit id, or "none"} |

### Validation and review

| Check | Verdict | Results file |
|-------|---------|--------------|
| Validation | {the nq-validate verdict line, or "not run" with the reason} | {the validation results file, or "none"} |
| Review | {the nq-review-code verdict line, or "not run" with the reason} | {run folder}/review-{n}.md, or "none" |

Fix rounds: {rounds run} of {review_max}

### Ordered checks

| Check | Commit | Results file | Findings |
|-------|--------|--------------|----------|
| {the check, as the user's order names it} | {the commit it read, or "none"} | {run folder}/ordered-check-{m}.md, or "none" | {confirmed} confirmed, {not confirmed} not confirmed, or "not run" with the reason |

### Deciding commands

| Command | Exit code |
|---------|-----------|
| {command} | {exit code, "skipped", or "not run" with the reason} |
| secret scan | {the scanner's exit code and the scan's verdict line, or "not run" with the reason} |

### Open findings

| Finding | Source | Rounds |
|---------|--------|--------|
| {the finding word for word, with file:line} | {results file, or the command} | {rounds run} of {review_max} |

### Review notes

| Finding | Results file |
|---------|--------------|
| {a review finding outside the change, word for word, with file:line} | {run folder}/review-{n}.md |

### Checkpoint

Question: {the question}
Answer: {the user's answer, or "not asked" with the reason}

{verdict line}
```

| Placeholder | Value |
|-------------|-------|
| `{plan folder}` | The plan folder of a planned run |
| `{work branch}` | The output of `git branch --show-current` |
| `{base-id}` | The full id of the base commit |
| `{head-id}` | The full id that `git rev-parse HEAD` prints at Step 10 |
| `{run folder}` | The run folder from the Run folder section of `units.md` |
| `{n}` | The number of the review, from 1 |
| `{review_max}` | The limit from the Limits section of `units.md` |
| `{verdict line}` | The run's verdict line, by the Verdict element of `SKILL.md`. It is the last line of the report |
