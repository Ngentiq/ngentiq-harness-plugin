<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Output layout

Print the output in this layout, with the sections in this order.

```
## Architecture check: {scope}

### Counts

| Severity | Count |
|----------|-------|
| Error | {count} |
| Warning | {count} |
| Info | {count} |

Files checked: {count}
Files not checked: {each set-aside file with its reason, or "none"}
Rules applied: {CLAUDE.md and each architecture or standards file the check read, or "none, graph checks only"}
Missing standards files: {each missing architecture or standards file, or "none"}
Cycles: {count} new, {count} existing

### Errors

#### {file path}:{line}
- Check: {check name}
- Category: {category}
- Confidence: {confirmed|likely|possible}
- Fault: {the fault, in one sentence}
- Import: {the import line}
- Rule: {each broken rule with its file and line}
- Cycle: {each import in the chain, such as "a.ts:3 imports b.ts, b.ts:7 imports a.ts"}

### Warnings

{the findings with the severity warning, in the form above}

### Info

{the findings with the severity info, in the form above}

### Files with no finding

{each checked file with no finding, or "none"}

Verdict: {PASS|FAIL|ERROR}
```

## Fill-in rules

- `{scope}` is the mode with its source: `uncommitted changes`, `staged changes`, `<ref>...HEAD` or the given paths.
- A severity section with no finding holds the word `None`. Leave out the Info section when it has no finding.
- The `Import:` line appears on every finding except an unmapped file finding.
- The `Rule:` line appears only on a rule check finding.
- The `Cycle:` line appears only on a cycle finding.
- The verdict line is the last line. Its parentheses hold the reason or the count, as the Verdict section of `SKILL.md` sets out.
