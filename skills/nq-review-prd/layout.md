<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Output layout

Print the output in this layout, with the sections in this order.

```
## PRD review: {title}

PRD: {PRD file}
Sections found: {found} of {expected}
Functional requirements: {count}
Assumptions: {count}
Feasibility checked by: {inline, the agents that ran with each failed agent named, or "no reference"}

### Sections

| Section | Status | Findings |
|---------|--------|----------|
| Document header | {PASS|FAIL} | {the findings, or "none"} |
| {each section with its own pass rule, in the order of checks.md} | {PASS|FAIL} | {the findings, or "none"} |
| {each other section with a finding, in the order of checks.md} | FAIL | {the findings} |

### Requirement findings

| FR id | Issue type | Finding |
|-------|------------|---------|
| {FR-001} | {ambiguity|testability|completeness} | {the finding, in one sentence} |

### Feasibility

| Reference | Kind | Section | Flag | Detail |
|-----------|------|---------|------|--------|
| {path or name} | {file|name|pattern} | {section} | {VERIFIED|UNVERIFIED|CONFLICT} | {the reason, with the file that settles it} |

### Assumptions

| Section | Assumption |
|---------|------------|
| {section} | {the text of the ASSUMPTION marker} |

### Open input

| Place | Missing |
|-------|---------|
| {section or "Document header"} | {the text of the NEEDS-INPUT marker} |

### Open questions

1. {question} (status: {status}, proposed resolution: {resolution or "none"})

### Questions to settle

**Q1: {section}** {the question whose answer makes the section pass}
Answer:

Verdict: {PASS|FAIL}
```

## Fill-in rules

- `{title}` is the text of the PRD's first-level heading, or the PRD file's name when the PRD has none.
- `{expected}` is the number of sections and subsections in `checks.md`.
- The Sections table always holds the document header row and one row for each section with its own pass rule. It holds a row for any other section only when that section has a finding.
- Leave out the Requirement findings, Feasibility, Assumptions, Open input and Open questions sections when each has no entry.
- The Open questions section lists every question in section 11 whose status is `Open`.
- The Questions to settle section appears only on `FAIL`. It holds one question for each failing row of the Sections table, in the table's order. Each question asks for one answer that can go straight into the PRD.
- The verdict line is the last line. Its parentheses hold the count of failing rows on `FAIL`, as the Verdict section of `SKILL.md` sets out.
