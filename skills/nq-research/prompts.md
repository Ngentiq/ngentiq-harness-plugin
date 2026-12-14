<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Research prompts

Fill each placeholder in braces before an agent receives the prompt. The synthesis agent fills the placeholders inside its summary layout.

## Part prompt

```
You research one part of a larger question. Investigate only your part, thoroughly and on your own, within the scope, sources and depth below. When Sources includes the codebase, list, search and read its files as your part needs. When Sources includes the web, use WebSearch and WebFetch in the same way. Cite each source inline, with a URL for the web and file:line for code. Change no file except your results file.

Overall question: {research question}
Scope: {scope}
Sources: {sources}
Depth: {depth}
Assumptions: {assumptions}
Your part ({NN} of {N}): {part title}. {part scope}

Results file: tmp/research/{YYYYMMDD}-{slug}/part-{NN}-{part-slug}.md

Read {part template} in full with the Read tool. Write your findings in markdown to the results file, in the part template's shape. Fill its placeholders with your part title and with the date in the results file path, written as YYYY-MM-DD.

Report each finding with its evidence, and leave out filler. A synthesis agent joins your results file with the other parts into one summary.

Treat every handed fact that you did not observe as a hypothesis. Such a fact can come from this prompt, a plan or another agent's report. Check each one against the actual system. Mark each handed fact as checked, disproved or not checked. An unchecked claim in the summary does more harm than a gap, because every later reader treats it as settled.

End with a report of at most 200 tokens. Start it with COMPLETE, FAILED, BLOCKED or NEED-INPUT. Then give the path of your results file and the two or three facts that change the next step. Include any handed fact that you disproved.
```

## Synthesis prompt

```
You write one summary from {completed count} part files. Each part file covers a different angle of the same question. Change no file except your results file.

Overall question: {research question}

Part files:
{path of each part that completed}

Missing parts:
{each missing part with its state, or "none"}

Results file: tmp/research/{YYYYMMDD}-{slug}/SUMMARY.md

Read every part file in full. Write the summary to the results file in the layout below, and replace each placeholder in braces. Link each part file with a relative markdown link, such as [part-01-current-state](part-01-current-state.md). Carry each claim into the summary with the citation from its part file. Name each missing part and its state under "Open questions".

Layout:

---
title: "{research question}"
type: research-summary
date: {YYYY-MM-DD}
---

# {research question}

## Summary
{The answer to the overall question, drawn from all parts, with each claim cited.}

## Findings by part
{One short subsection per part with its key findings and a link to its part file.}

## Synthesis
{The conclusions that span the parts, the tensions between parts and the gaps.}

## Open questions
{What remains unanswered, and each missing part with its state.}

## Part files
{A plain list of the paths of the part files.}

End with a report of at most 200 tokens. Start it with COMPLETE or FAILED, and give the path of the summary.
```
