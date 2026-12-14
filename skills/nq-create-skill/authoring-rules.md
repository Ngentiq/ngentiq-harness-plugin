<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Writing rules for a custom skill

The text of a custom skill follows these rules. The `nq-write-plain` skill holds the full prose rules.

- **One instruction per sentence.** Each sentence gives one instruction or states one fact.
- **Who acts.** Each instruction names who acts, such as Claude, the user or a named tool.
- **A checkable end.** Each step ends with a `Done when` line that names a state a reader can check, such as a file that exists or a block that is printed.
- **Every state covered.** The steps say what happens in each state the run can reach. That covers a missing argument, a missing file, an unanswered question and a failed command.
- **An ask carries its condition.** A sentence that asks the user names the condition for the question, such as "When the file names no owner, ask the user for one."
- **Grants for what the steps use.** `allowed-tools` lists only the tools and commands that the steps run and that would otherwise prompt. A Bash grant names its command, such as `Bash(git status)`, and is never bare `Bash`.
- **Present tense.** The text says what to do. It holds no history, no version and no account of how the skill came to be.
- **One name per thing.** Each file, value and placeholder keeps one name throughout the skill.
- **No attribution.** The skill names no tool that wrote it.
