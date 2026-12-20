<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# The layout of a hand-over file

## What the file holds

```markdown
# Hand-over: <topic>

Written on <date and time, from `date`>. Every line below was true then and may have changed since. Read each branch, pull request, issue and checkout from its source before you act on it, with `nq-check-state` where the plugin is installed.

## The goal
<What the user asked for, in the user's words where you have them.>

## What the next session does
<The next steps, in order. Each ends on a condition that one check settles.>

## What is done
<One line for each finished part, with the path or the URL that holds it.>

## What is left
<Each open part, and what blocks it.>

## Decisions that wait on the user
<Each open question, with the answer you recommend and why.>

## State when this was written
| Item | State | Read with |
|---|---|---|
| <branch, worktree, pull request, issue or stash> | <its state> | <the command that read it> |

## Skills to load
<The skills the next session loads before it starts.>

## The rules
<The project's decision or standards documents for the area, by full path, and the rules this work is under, such as those of the project's instruction file.>
```

## How to write it

- **Point, do not copy.** What a plan, a decision document, an issue, a commit or a diff already holds stays there. Give its path or its URL.
- **Read the state as you write it.** Each row of the state table comes from a command you ran in this turn.
- **List everything you made.** Every worktree, branch, stash and open pull request of this session is a row, so the next session can clean up what this one left.
- **Keep a fact apart from your conclusion.** Give the source of each fact, and mark each conclusion as yours.
- **Say what you ruled out**, so the next session does not repeat it.
- **Shape it to the next session's work.** When the user says what the next session is for, lead with what that work needs and leave out the rest.
- **Leave out every secret**, token, password and personal detail.
