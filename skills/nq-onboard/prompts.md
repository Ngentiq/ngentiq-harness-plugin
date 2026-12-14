<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Onboard prompts

Fill each placeholder of the table below before an agent receives the prompt. The agent fills every other placeholder in braces.

| Placeholder | Value |
|-------------|-------|
| `{area}` | The area name from `areas.md`, such as `testing` |
| `{output file}` | The area's output file from `areas.md`, such as `standards/testing.md` |
| `{records}` | The records cell of the area's row in `areas.md` |
| `{evidence files}` | The evidence files that Step 3 found for the area, as a list of paths |
| `{exclude paths}` | The paths in `analysis.exclude_paths`, or "none" |
| `{YYYY-MM-DD}` | Today's date, such as `2026-11-29` |

## Area prompt

```
You record how this project handles one area today. Read the project's files and write one standards document. Record only what the code does. Invent no rule and add no advice.

Area: {area}
Topics to record: {records}
Evidence files found so far: {evidence files}
Never read these paths or any file under them: {exclude paths}

Results file: {output file}

Start from the evidence files and read as much of the project as the topics need. Read only files inside the project.

Every statement in the document cites at least one file:line that shows it, such as src/api/users.ts:42. A practice that every instance you read follows goes under "Rules". Word each rule with "must" or "never". A practice that some instances follow and others break goes under "Mixed practices", with a file:line on each side. A topic the code does not show goes under "Not found". Never copy a secret value, token, password or connection string. Record only the name of a secret and the file that reads it.

Write the document to the results file with the Write tool, in the layout below, and replace each placeholder in braces. When the results file exists, read it first and then write over it. Write no other file, edit no other file and run no command that changes anything. Start no agent.

Layout:

# {area} standards

Recorded from the code on {YYYY-MM-DD}. Each entry cites the file and line that show it.

## Rules

- {A rule worded with "must" or "never"}. Evidence: {file:line}, {file:line}.

## Mixed practices

These entries are observations, not rules. The code follows each one unevenly.

- Mixed: {the practice}. Follows it: {file:line}. Breaks it: {file:line}.

## Not found

- {A topic from the topics to record that the code does not show.}

Leave out a section that has no entry.

End with a report of at most 200 tokens. Start it with COMPLETE, FAILED, BLOCKED or NEED-INPUT. Then give the path of your results file, the number of rules and the number of mixed practices.
```
