<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Prose rules

## Words

| # | Rule | Fault | Repair |
|---|------|-------|--------|
| 1 | Use the common, exact word, such as "is" or "has" in place of a longer verb that means only that. Define a specialist term the first time the reader meets it. | "The flag functions as a switch and features two states." | "The flag is a switch with two states." |
| 2 | Give each thing one name and repeat that name every time. | "The worker writes the file. The agent then commits it." (one actor) | "The worker writes the file and commits it." |
| 3 | Make every "this", "that" or "it" point to a noun the reader can name, and write the noun where it would not. | "The lock was held and the job crashed. This stopped the run." | "The held lock stopped the run." |
| 4 | Delete any word, phrase or trailing clause that adds no fact, and turn a noun that hides a verb back into the verb. | "With the aim of performing a validation of the input, the hook runs, ensuring safety." | "The hook validates the input." |
| 5 | Say the literal thing in place of a figure of speech, an image noun or an object given wishes. | "The parser is hungry for tokens." | "The parser reads tokens." |

## Sentences

| # | Rule | Fault | Repair |
|---|------|-------|--------|
| 6 | Give each sentence one idea and at most two clauses. | "The hook reads the file, which it hashes, and if the hash differs it blocks the call." | "The hook hashes the file. A changed hash blocks the call." |
| 7 | Make the actor the subject, and use the passive only when the actor is unknown or does not matter. | "The branch was merged." | "The release script merged the branch." |
| 8 | Cut staging, which covers a denial of a claim nobody made, a question the text answers itself, a fragment written for effect and an exclamation mark. | `Is it a linter? No. It's a gate. Final!` | "The check blocks the commit when it fails." |
| 9 | Name as many items as exist, not three by habit. | "The install is fast, simple and seamless." (one measured fact) | "The install takes 40 seconds." |
| 10 | Write whole sentences with their articles and verbs, and spell out arrows, slashes and shorthand. | `cache stale -> clear w/ script and/or restart` | "The cache is stale, so clear it with the script or restart." |

## Order

| # | Rule | Fault | Repair |
|---|------|-------|--------|
| 11 | Lead each reply, section and paragraph with its point, then give the support. | "We compared three options over two days and chose the second." | "We chose the second option. The other two failed the load test." |
| 12 | Spend no sentence on the text itself, so write no preview, no count of coming points and no first line that restates the heading. | "In this section we look at two problems." | "The install needs 2 GB of free disk." |
| 13 | Stop after the last fact or the next step, with no recap, moral or forecast. | "All in all, this sets us up well." | "Next, run the suite on the release branch." |
| 14 | Use a list or table only for parallel items, ordered steps or a comparison, and write a chain of reasons as prose. | Four bullets that are the steps of one argument. | One paragraph that joins the steps with "because" and "so". |

## Claims and tone

| # | Rule | Fault | Repair |
|---|------|-------|--------|
| 15 | Back each claim of importance, quality, speed or agreement with its fact, number, mechanism or named holder, or cut it. | "This greatly improves the build, as many agree." | "This cuts the build from 90 to 30 seconds." |
| 16 | Hedge once, at the exact point of doubt, and state everything else plainly. | "This could possibly fail in some cases." | "This fails when the disk is full." |
| 17 | Leave out praise, agreement, warm-up, offers and sign-offs. | `Happy to help! ... Let me know if you need more.` | The answer alone. |

## Punctuation and marks

| # | Rule | Fault | Repair |
|---|------|-------|--------|
| 18 | Use no em dash and no en dash anywhere in the text. Join words and clauses with a period, a comma or a conjunction. | `The run failed — the disk was full.` | "The run failed because the disk was full." |
| 19 | Use a colon only before a list, an example, a value or a block, never between two clauses. | `The cause is clear: a key is missing.` | "The cause is a missing key." |
| 20 | Bold only a term the reader must find again, never for emphasis or as a label that its line repeats. | `**Speed:** Speed went up.` | "Start-up time fell from four seconds to one." |
| 21 | Write headings in sentence case that name the content, and put no emoji or decoration anywhere. | "Getting Started With Hooks" with an emoji after it. | "Set up the hooks" |

## Scope notes

- A hyphen inside a compound word, such as "start-up", is not a dash. Write a number range with a hyphen or with "to", such as "10-20" or "10 to 20" (rule 18).
- Parentheses may hold a short gloss, definition or reference, never a second clause (rule 18).
- An established technical name, such as "branch" or "hook", is a literal term and not a figure of speech (rule 5).
- Headings, list items and table cells may be fragments (rules 8 and 10).
