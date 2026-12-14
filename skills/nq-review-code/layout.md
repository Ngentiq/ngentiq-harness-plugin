<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Output layout

Print the output in this layout, with the sections in this order.

```
## Code review: {scope}

### Counts

| Severity | Count |
|----------|-------|
| Critical | {count} |
| Error | {count} |
| Warning | {count} |
| Info | {count} |

Files reviewed: {count}
Files not reviewed: {each set-aside file with its reason, or "none"}
Standards applied: {CLAUDE.md and each standards file the review read, or "none, general checks only"}
Missing standards files: {each missing standards file, or "none"}

### Critical

#### {file path}:{line}
- Check: {check name}
- Category: {category}
- Confidence: {confirmed|likely|possible}
- Fault: {the fault, in one sentence}
- Rule: {the rule with its file and line}

### Errors

{the findings with the severity error, in the form above}

### Warnings

{the findings with the severity warning, in the form above}

### Info

{the findings with the severity info, in the form above}

### Files with no finding

{each reviewed file with no finding, or "none"}

Saved to: {saved file}
Verdict: {PASS|FAIL|ERROR}
```

## Fill-in rules

- `{scope}` is the mode with its source: `uncommitted changes`, `staged changes`, `<ref>...HEAD` or the given paths.
- A severity section with no finding holds the word `None`. Leave out the Info section when it has no finding.
- The `Rule:` line appears only on a standards finding.
- The `Saved to:` line appears only with `--save`, and only in the printed output. The saved file leaves it out.
- A failed save prints its `ERROR:` line in place of the `Saved to:` line.
- The verdict line is the last line. Its parentheses hold the reason or the counts, as the Verdict section of `SKILL.md` sets out.
