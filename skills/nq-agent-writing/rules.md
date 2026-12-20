<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Rules for a document that an agent reads

The aim is that the agent follows the same process on every run.

## Pointers

A **pointer** is a line the agent always has in its context that names material it does not have, and says when to read it. The description of a skill is a pointer. So is a row in a table of an instruction file that names a file and when to read it.

The wording of the pointer decides whether the agent reads the material. When an agent skips material it needs, improve the wording of the pointer first. Move the material into the main file only when that fails.

A pointer says what the material is and lists each **case** that calls for it.

- Put the word that names the case first.
- Write one trigger for each case. Two words for the same case are one case written twice.
- Leave out what the material says about itself.

## The two costs

| Cost | Who pays | When |
|---|---|---|
| Context | The agent | On every turn, for each always-loaded line: a line of `CLAUDE.md` or the description of a skill |
| Memory | The person | Whenever the person has to remember that a document exists and when to reach for it |

Material behind a pointer costs the agent only the pointer's line. Material with no pointer depends on the person's memory alone. Use the person's memory where the person's judgment matters, and nowhere else.

## The three places for content

A document holds **steps**, which the agent does in order, and **reference**, which the agent looks up. Each piece goes in one of three places, by how soon the agent needs it.

| Place | Holds |
|---|---|
| A step in the file | What the agent does, in order |
| Reference in the file | What every case needs to look up |
| Reference in another file, behind a pointer | What only some cases need |

- Keep in the file what every case needs. Move behind a pointer what only some cases reach, such as a part of an instruction file that only some work needs.
- Keep one concept under one heading, with its definition, its rules and its exceptions together.
- A file that is too long fails even when every line is true. The agent gives each line less attention. Move reference out, or split the file by case.

## Steps and completion criteria

Every step ends on a **completion criterion**, the condition that tells the agent the step is done.

| Property | Question | Weak | Strong |
|---|---|---|---|
| Clear | Can the agent tell done from not done? | "Understand the module" | "Each public type of the module is listed with its file" |
| Demanding | How much does it require? | "Produce a list of changes" | "Every changed model is accounted for" |

A vague criterion lets the agent end the step early, because the steps after it are in view. Fix that in this order:

1. Make the criterion clearer.
2. When it cannot be made clearer and the agent still rushes, move the later steps out of view. That needs a real boundary: a hand-over to another session or an agent with its own brief.

A demanding criterion works on reference too. "Every rule applied" asks the same of a list of rules as "every step done" asks of a sequence.

## Key terms

A **key term** is one word or short phrase that stands for a whole behaviour. Use it the same way every time, and never swap in a synonym.

- Take the term from the project's `GLOSSARY.md` when it is there. Take a word the reader already knows before you coin one, since a coined word needs a definition.
- Use the same term in the document, in the code and in your prompts. The agent then links a prompt to the document that holds the term.
- Where one idea is spelled out in three places, name it once and use the name.

**State the target, not the ban.** A ban names the behaviour you do not want, and the agent reads that name. Write "write one-line comments", not "do not write long comments". Keep a ban for a hard limit that has no positive form, and write the target beside it.

## Pruning

- **One place for each meaning.** A rule that stands in two files is changed in one and forgotten in the other. Point to the place that holds it.
- **Do not restate what the agent can read.** A script in `package.json`, a setting in a config file and the layout of a folder are one command away, and a copy of them is soon out of date. Write down what no file shows: the reason for a choice, the convention nobody wrote, the trap.
- **Check each line against the present.** A line that no longer bears on the work goes. Give a caution its date and its cause, so a later reader can tell whether it still holds.
- **Delete a line that changes nothing.** When the agent would do the same without the sentence, delete the whole sentence. Settle a disagreement about such a line by running the document, not by debate.

## When the document is a skill

| Kind | Frontmatter | Who starts it | Cost |
|---|---|---|---|
| The agent can start it | A `description` that lists the cases | The agent, another skill or the person | Context, on every turn |
| Only the person starts it | `disable-model-invocation: true`, and a one-line `description` for the person | The person | Memory |

- Let the agent start a skill only when the agent must reach it by itself, or another skill must.
- Reference that two skills share goes into one skill that the agent can start, or into a plain file that both point at.
- Split one skill into two when a later step makes the agent rush an earlier one, or when one part needs its own trigger.
