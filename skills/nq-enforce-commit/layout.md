<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Output layout

Replace each `{field}`, and print one row per check. A status is `pass`, `n/a` or the severity the check failed with. The verdict line comes after this layout as the last line of the output.

```
## Commit check

### Commit message

> {the commit message}

### Message checks

| Check | Status | Details |
|-------|--------|---------|
| {check} | {status} | {what was found, such as the type or the summary length} |

### File checks

| Check | Status | Details |
|-------|--------|---------|
| {check} | {status} | {what was found, or "none"} |

Files checked: {N}
Blocking: {N} errors, {N} critical
Not blocking: {N} warnings, {N} info
```

In range mode, print this table in place of the commit message and the message checks:

```
### Commits

| Commit | Subject | Checks that did not pass | Status |
|--------|---------|--------------------------|--------|
| {short hash} | {subject} | {each check with its severity, or "none"} | {the most severe status} |
```

The order of severity, from most to least, is `critical`, `error`, `warning`, `info` and `pass`.
