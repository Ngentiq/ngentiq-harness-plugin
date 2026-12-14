<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# PRD checks

Each finding points at one section of the PRD or at the document header. A section or the header with at least one finding fails. Two checks that raise the same fault at the same place make one finding.

## Sections

The PRD has these sections and subsections, in this order. Top-level sections are second-level headings, such as `## 1. Overview`. Subsections are third-level headings, such as `### 1.1 Problem Statement`.

| Section | Subsections |
|---------|-------------|
| 1. Overview | 1.1 Problem Statement, 1.2 Proposed Solution, 1.3 Success Criteria |
| 2. Background & Research | 2.1 Market Context, 2.2 User Research, 2.3 Competitive Analysis, 2.4 Technical Research |
| 3. Requirements | 3.1 User Personas, 3.2 Functional Requirements, 3.3 Non-Functional Requirements, 3.4 Out of Scope |
| 4. Architecture & Design | 4.1 System Architecture, 4.2 Component Design, 4.3 Data Model, 4.4 Integration Points |
| 5. Configuration | 5.1 Configuration Schema, 5.2 Default Behavior, 5.3 Migration Path |
| 6. User Experience | 6.1 User Flows, 6.2 Error States, 6.3 Observability |
| 7. Implementation Plan | 7.1 Phases, 7.2 File Inventory, 7.3 Dependency Graph |
| 8. Testing Strategy | 8.1 Test Framework, 8.2 Test Categories, 8.3 Key Test Cases, 8.4 Performance Tests |
| 9. Security & Compliance | 9.1 Security Considerations, 9.2 Compliance Impact |
| 10. Risks & Mitigations | none |
| 11. Open Questions | none |
| 12. Appendix | 12.1 Glossary, 12.2 References, 12.3 Change Log |

A heading matches a section when its text equals the section's number and name, ignoring case and a period after the number. A section with no matching heading is a finding against that section. The section holds every line from its heading to the next heading of the same or a higher level.

## Document header

The document header is every line above the first section heading. It passes when all of these hold:

- A first-level heading gives the title.
- These five lines follow the title, one per line and in this order: `**Status**:`, `**Author**:`, `**Date**:`, `**Version**:`, `**Target Release**:`.
- The status is one of `Draft`, `Approved`, `In Progress`, `Implemented` and `Superseded`.
- The date has the form `YYYY-MM-DD`.

Each condition that fails is one finding against the document header.

## Markers

| Marker | Meaning | Effect |
|--------|---------|--------|
| `<!-- NEEDS-INPUT: {what is missing} -->` | The writer could not supply a value | In a section, a finding against that section. In the document header, listed in the output and never a finding |
| `<!-- ASSUMPTION: {text} -->` | Neither the user nor a read of the code confirmed the content before it | Listed in the output and never a finding |

The header rule wins over the section rule, so a `NEEDS-INPUT` marker in the document header never fails the review. The `<!-- NEEDS-INPUT: author -->` marker in the Author column of the 12.3 Change Log table gets the same exemption as the author marker in the document header. It is listed in the output and never a finding.

## Placeholders

Search the whole PRD, the document header included. Each match is a finding against the section or the header that holds it.

| Kind | Matches |
|------|---------|
| Bracket placeholder | A bracketed word or phrase that reads as an instruction to the writer, such as `[TBD]`, `[fill in]` or `[Author Name]` |
| Brace placeholder | A braced word or phrase that reads as an instruction to the writer, such as `{requirement}`, `{target}` or `{how measured}` |
| Marker word | `TBD`, `TODO` or `FIXME` outside a `NEEDS-INPUT` or `ASSUMPTION` marker |
| Template comment | `<!-- TEMPLATE:` |
| Writer instruction | A sentence addressed to the writer of the PRD and not to its reader, such as "Explicitly list what this PRD does not cover." |

## Pass rules

A section passes when no finding points at it. It must also hold text, a table or subsections beyond its heading and its markers. A section that holds only a `NEEDS-INPUT` marker beyond its heading has that marker's `NEEDS-INPUT` finding and fails no other check. A section in the table below must also meet its own rule. The single line `Not applicable to this feature.` is allowed only in a section with no pass rule of its own. 3.3 Non-Functional Requirements is the one exception, because its own rule allows the line.

| Section | Passes when |
|---------|-------------|
| 1.1 Problem Statement | At least two sentences state the problem. |
| 1.2 Proposed Solution | It describes a concrete approach. |
| 1.3 Success Criteria | Every row has a specific metric or observable outcome, a target and a measurement method. "Improved performance" fails. |
| 3.1 User Personas | At least one persona has a role and a need. |
| 3.2 Functional Requirements | It has at least one requirement row. Every row has a unique id of the form `FR-001`, a requirement, a priority of `P0`, `P1` or `P2`, and acceptance criteria that decide pass or fail. No two rows describe the same behavior differently. No two criteria contradict each other. The PRD defines every term in the rows. |
| 3.3 Non-Functional Requirements | Every row has a constraint and a target, or the section holds the single line `Not applicable to this feature.` |
| 3.4 Out of Scope | It lists at least one item or states that nothing is out of scope. |
| 4. Architecture & Design | Its subsections describe the architecture and name the affected components. |
| 4.2 Component Design | Every row names a file or component and its responsibility. |
| 7.1 Phases | It has at least one phase, and every phase has concrete deliverables. |
| 7.2 File Inventory | It lists new or modified files, or a sentence gives the reason for none. |
| 8. Testing Strategy | Its subsections define test cases or a testing approach. |
| 11. Open Questions | No question has the status `Open` with an empty proposed resolution. Each such question is a finding. |

An acceptance criterion fails when it does not decide pass or fail, such as "works correctly", "handles edge cases gracefully" or an unquantified "fast", "reliable" or "user-friendly". A finding on a row of 3.2 also names the row's id and one issue type: `ambiguity`, `testability` or `completeness`.

## Feasibility

These references are checked against the code:

| Kind | References |
|------|------------|
| File | Every file path in sections 4 and 7 |
| Name | Every function, class, module, command or skill that section 4 names as existing or as a dependency |
| Pattern | Every claim that the feature follows an existing pattern, such as "follows the layout of the auth module" |

A file holds when a file listing finds it. A name holds when a text search finds its definition. A skill holds when the project holds `.claude/skills/{skill}/SKILL.md`, or when `{skill}/SKILL.md` exists in the plugin's skills folder, the folder one level above the folder of this file. A pattern holds when the named code exists with the structure in the PRD's claim.

Each reference gets one flag:

| Flag | When | Effect |
|------|------|--------|
| `VERIFIED` | The code holds the reference, and it agrees with the PRD | None |
| `UNVERIFIED` | The code does not hold the reference, and the PRD does not call it existing or modified | Listed in the output and never a finding |
| `CONFLICT` | The code contradicts the PRD in one of the cases below | A finding against the section that names the reference |

The code contradicts the PRD in these cases:

- The PRD calls a reference new, and the code holds it. This case applies only when the PRD's `**Status**:` is `Draft`. For any other status, a reference that the PRD calls new and the code holds is `VERIFIED`, because the build may have made it.
- The PRD calls a reference existing or modified, and the code does not hold it.
- A claimed pattern differs from the code.

`CONFLICT` wins over `UNVERIFIED`. A missing reference that the PRD calls existing is a `CONFLICT`.
