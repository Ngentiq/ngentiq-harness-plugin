<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# The layout of a brief

## The parts of a brief

Write the parts in this order. Leave no part out. A part with nothing to say holds the word "None".

```markdown
# <the ask in one line>

## Ask
<One or two sentences. What the reader does, and for which project.>

## Current behavior
<What happens now, with the source of each fact. For a review, what exists to be reviewed.>

## Desired behavior
<What is true when the work is finished. Name the edge cases and the errors.>

## Where to look
<The types, functions, routes, settings and files that the reader starts from.>

## Where the work happens
<The repository, the folder, the branch and its base. Or: read only, in a detached worktree.>

## Completion criteria
- [ ] <One criterion that one command or one reading settles>
- [ ] <The cleanup criteria of "How the work ends", which every brief carries>

## Out of scope
- <What the reader leaves alone>

## Rules
<The block of "The rules every brief carries", filled in.>

## Final report
<What the report holds and where it goes.>
```

## How to write each part

- **The ask comes first.** The reader knows from the first line what it is asked to do.
- **Say what, not how.** Describe what the system does when the work is finished. The reader reads the code fresh and chooses the way. Write "the token endpoint refuses a refresh token with no sign-in time", not "add an if statement in the handler".
- **Keep a fact apart from your conclusion.** Give the source of each fact: a path, a command or the user's words. Mark each conclusion as yours and say that no source states it. The reader acts on the brief, so an unmarked guess leads the reader to change something.
- **Say what you ruled out**, so the reader does not repeat it.
- **Each criterion is settled by one check.** "Running the fast tests exits 0" is a criterion. "The feature works" is not one.
- **Ask for all of it where all of it matters.** "Every route that reads a Tenant is listed" makes the reader look at every route. "List the routes" does not.
- **State the target, not the ban.** Write "work in the worktree named above". A ban names the thing you do not want, and the reader reads that name. Keep a ban for a hard limit, and write the target beside it.
- **Name every limit in "Out of scope".** The reader then leaves the neighbouring feature alone.
- **Never write a secret, a token or a password into a brief.**

How exact the brief is depends on when the reader starts:

| The reader starts | Name |
|---|---|
| Now, as a thread or an agent | Files by full path, issues and pull requests by URL, and the base commit by its full id |
| Later, from an issue | Types, function names, routes and settings. Leave out file paths and line numbers, which change before the reader arrives |

## How the work ends

Every brief carries these completion criteria, word for word, after its own:

```markdown
- [ ] Each worktree you made is removed with `git worktree remove <path>`, with no `--force`. One that git refuses stays, and the report names it with git's message.
- [ ] Each local branch of yours that is merged is deleted with `git branch -d <branch>`. One that git refuses stays, and the report names it.
- [ ] No checkout is left on a merged branch. Each one you switched is back on its default branch and level with its remote.
- [ ] The report holds one table of every branch, worktree, pull request, issue and stash you made, each with its state as you read it at the end.
```

The "Final report" part says what else the report holds and where it goes:

- An agent ends with its report as its last message.
- A thread or a session that another session started sends its report to the session that started it, as its last action. The brief gives the id of the starting session and names the client's tool for the message, such as `t3_thread_send` in T3 Code. The starting session then ends its turn and does not wait on the reader with a timer.
- The report states what was done, what was not done and why, and every command that failed, with its output.

## The rules every brief carries

Put this block under "Rules", with each place in angle brackets filled in. Add the rules that the ask needs after it, such as a limit on containers or on a deploy.

```markdown
1. Fact rule. Write only what you read from a source in this session or what the user told you. This covers a reply, a document, a commit message, a pull request, an issue and a brief. A missing record is not a fact. When you find no record that something happened, do not write that it did not happen, and do not write that it did. When you are not 100 percent sure, ask the user before you write it.
2. Decisions. <each decision or standards document of the project for the area, by full path> holds the user's decisions for this work. It wins over the issue, the code and this brief. Do not question, reinterpret or re-ask a line in it. A point it does not cover goes to the user as a question before you build it.
3. Prose. Every reply, document, commit message, pull request and brief follows <the project's writing rules by full path, or the full path of skills/nq-write-plain/rules.md in this plugin when the project has none>.
4. Project rules. <each rule of the project's instruction file that binds a file the reader writes or a command it runs, word for word, such as a notice that every file carries>
5. Shell. <the paragraph that stands for {shell rule} in skills/nq-work/units.md of this plugin, word for word>
6. Models. Start each agent the way <the full path of skills/nq-work/models.md in this plugin> sets out for its kind of work, with the overrides in the model_selection section of .ngentiq/config.yml. Start no agent that has neither an agent type of that file nor a model.
7. Limits. <Say which of commit, push and pull request the reader may do.> Merge nothing. <Any other limit of this ask.>
```

Write rule 2 as `2. Decisions. None.` when the project has no decision or standards document for the area, and rule 4 as `4. Project rules. None.` when the instruction file binds nothing the reader does. Leave rule 5 out when `shell.one_command_rule` in `.ngentiq/config.yml` is `false`, and number the rules after it one lower.
