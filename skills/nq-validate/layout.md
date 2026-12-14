<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Results file layout

You, the validator, write the results file in this layout. The first section stays under 2,000 tokens. It opens with the `Verdict:` line and carries the requirement table and the findings. Longer evidence goes below the `---` line.

## Verdict

| Verdict | Meaning |
|---------|---------|
| `PASS` | Every requirement passes. |
| `FAIL` | At least one requirement fails. |
| `PARTIAL` | No requirement fails, and at least one requirement is partial. |
| `NEED-INPUT` | The results file holds an open question about the ask. This verdict replaces `PASS`, `FAIL` and `PARTIAL`. |
| `BLOCKED` | The inputs were not clean, or files changed during the pass. |
| `none` | The pass could not finish. |

## Layout

```
## Validation of {branch} against {base-ref} (blind)

Verdict: {verdict}
Graded: {base commit}..{HEAD commit}, plus uncommitted edits to tracked files
Excluded: {folder}
Files graded: {each changed path}
Confirmed findings: critical {critical}, error {error}, warning {warning}

Ask source: {each ask file path, or "the Ask: line of the prompt"}
| R  | Requirement   | Verdict                 | Evidence (file:line or command) |
|----|---------------|-------------------------|---------------------------------|
| R1 | {requirement} | {PASS, FAIL or PARTIAL} | {evidence}                      |

Affected tests: {each command and its result}
Own checks: {each check and its result}
Full suite: {the command and its result, or "not run" with the reason}
Live data: {the queries and the values they rebuilt, or "skipped" with the reason}
Crossfoot: {each check that applies and whether it foots, or "none apply"}

Confirmed findings, by severity:
- [critical] {file:line} ({confidence}): {failure scenario}. Evidence: {evidence}
- [error] {file:line} ({confidence}): {failure scenario}. Evidence: {evidence}
- [warning] {file:line} ({confidence}): {failure scenario}. Evidence: {evidence}

Unproven, not counted:
- [{severity}] {file:line}: {claim}. Missing: {the command or observation that would settle the claim}

Open questions about the ask:
- {question}
  - {interpretation} (the code implements this interpretation)
  - {interpretation}

Cause: {for a BLOCKED or none verdict, the cause and the files it names}

---

{longer evidence, such as full command output}
```

`{verdict}` is one value from the verdict table. `{branch}` is the output of `git rev-parse --abbrev-ref HEAD`. Write `none` for a section with nothing in it.

## Findings

- **Each finding carries its facts.** A finding has a `{file:line}`, a `{confidence}` of confirmed, likely or possible, and a `{failure scenario}`. The failure scenario gives the input, the wrong output and the harm.
- **Evidence or unproven.** A finding that misses a requirement cites that requirement as its evidence. Any other finding cites the command that reproduces it and the command's output. A finding with neither goes under Unproven and stays out of the counts.
- **An empty list needs the table.** A results file with no findings stands only with the full requirement table and its evidence.

## Severity

| Severity | Meaning |
|----------|---------|
| `critical` | A failed requirement, a wrong number that a user would see, a broken test suite or two components that disagree on screen. |
| `error` | A partial requirement, documentation that disagrees with the code, a crossfoot that holds only for some inputs or an order without a tie-break that a user would see. |
| `warning` | An order without a tie-break that no user sees yet, a hardening gap or a narrow edge case outside the ask. |

The three words belong to the one severity scale of the plugin, which `nq-review-code` also uses. The validation grades no finding `info`. A finding under Unproven carries the severity it would have, and it stays out of the counts.

A crossfoot check that does not foot is at least `error`.

## Open questions

- **Give each question its interpretations.** Write one interpretation per line. Mark the interpretation that the code implements. Say what each interpretation would change about the numbers.
- **Back a recommended interpretation.** Give the fact or the file that supports it.
- **Offer only real interpretations.** Never add a weak interpretation to make another one look better.
