<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Setup result layout

Step 4 shows the values table. Step 8 prints the result in this layout:

```
Project setup

| Key | Value | Source |
|-----|-------|--------|
| {key} | {value} | {source} |

Offered sub-projects: {offered}

Fix severity: {severity} is recommended ({reason}). With warning, nq-work also fixes the warning findings of the validation, and the warning findings of the review on the lines a change touches. With error, those findings go to the report and no fix round runs for them.

File text
{file text}

Output of the check
{the lines of the validation program}

.ngentiq/config.yml {action}.
.ngentiq/config.yml is complete. Nothing was added.
No key has a value to write. Nothing was written.
Dry run: nothing was written.

Child repositories

| Child repository | Note in instruction file |
|------------------|--------------------------|
| {child} | {note state} |

Run files land in tmp/, which git does not ignore here. Add the line tmp/ to .gitignore to keep them out of commits.

Agent worktrees land in .claude/worktrees/, which git does not ignore here. Add the line .claude/worktrees/ to .gitignore to keep them out of commits.

Plan folders land in plans/, which git does not ignore here. Add the line plans/ to .gitignore to keep them out of commits, or set plans.commit to true in .ngentiq/config.yml to commit them.

Next, /nq-setup-lint registers the lint commands.
```

## Values

| Placeholder | Value |
|-------------|-------|
| `{key}` | A key of the key set from Step 1, such as `project.name` |
| `{value}` | The key's value. The sub-projects show as `{path} ({name})`, joined by a comma and a space. The protected branches show joined by a comma and a space. A check command shows as its name, a colon, a space and its command, such as `typecheck: npm run typecheck`. A key without a value shows `none, keeps its default`. |
| `{source}` | The source that `detect.md` gives, or `given` for a value the user gave in Step 4 |
| `{offered}` | Each offered sub-project as `{path} ({name})`, joined by a comma and a space |
| `{severity}` | The value that `detect.md` gives for `verification.fix_severity`, `error` or `warning` |
| `{reason}` | The source that `detect.md` gives for `verification.fix_severity`, such as `commit count 41` |
| `{path}` | The folder of a sub-project, relative to the project root |
| `{name}` | The name of a sub-project |
| `{file text}` | The text from Step 3 |
| `{action}` | `written` for a new file, or `edited` for an existing file |
| `{child}` | The folder of a child repository, relative to the project root |
| `{note state}` | The child's state at the end of Step 7: `no note`, `one marker`, `matches`, `differs`, `added`, `replaced` or `write failed`. After `one marker`, add `, repair the note by hand` |

## Sections to leave out

- Leave out the table and the offered line when Step 1 found the file complete.
- Leave out the offered line when no sub-project was offered, or when the user took the offered sub-projects.
- Leave out the fix severity line when `verification.fix_severity` is not in the key set, or when the user gave its value in Step 4.
- Leave out the File text section unless Step 3 built the file text and the run is a dry run or ended with `ERROR (no confirmation)`.
- Leave out the Output of the check section unless Step 6 ended with `Verdict: ERROR`.
- Print the `{action}` line only when Step 5 wrote the file. Print the complete line only when Step 1 found the file complete. Print the nothing-written line only when Step 5 had no file text to write. Print the dry-run line only with `--dry-run`.
- Leave out the Child repositories section when Step 7 found no child repository.
- Print the run files line only when the program of Step 8 printed `NOT-IGNORED tmp/`.
- Print the worktrees line only when the program of Step 8 printed `NOT-IGNORED .claude/worktrees/`, and Step 8 does not leave the line out.
- Print the plan folders line only when the program of Step 8 printed `NOT-IGNORED plans/`, and Step 8 does not leave the line out.
- Print the Next line only with `Verdict: PASS` and without `--dry-run`.

The verdict line ends the output.
