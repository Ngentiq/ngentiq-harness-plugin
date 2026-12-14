<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Command status

`nq-lint-standards` and `nq-check-test-coverage` run a command that the project names and take a verdict from its exit code. Both run the command and give it a status by the rules below.

## The run

Run the command with one Bash call, exactly as Step 1 of the skill gives it, with no added flag, wrapper, pipe or `cd`. Set the timeout of the Bash call to its maximum of 10 minutes. Claude Code asks the user for permission unless the project already allows the command.

Record the exit code, the line count of the combined output and the last 20 lines of that output.

## The status

Give the command one status from the table below.

| What happened | Status |
|---------------|--------|
| The command exited 0. | `pass` |
| The command exited with a code other than 0, 126 or 127. | `fail` |
| The user or the permission system denied the run. | `run denied` |
| The Bash call reached its timeout. | `timed out` |
| The shell found no such program or could not execute it, with exit code 127 or 126. | `could not start` |
