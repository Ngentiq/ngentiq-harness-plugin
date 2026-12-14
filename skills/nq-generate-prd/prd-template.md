<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->
<!-- The notice above belongs to this template file. Leave it out of every file written from it. -->

# PRD template

Write the PRD in the layout below. Replace each placeholder in braces with content. Keep every section and subsection heading with its number and name. A section or subsection that does not apply to the feature keeps its heading and holds the single line `Not applicable to this feature.` That line is allowed only in a section with no pass rule of its own under the Pass rules heading of `checks.md` in the folder of the nq-review-prd skill. 3.3 Non-Functional Requirements is the one exception, because its own rule allows the line. A table keeps its columns and gets one row per item.

````markdown
# {PRD title}: Product Requirements Document

**Status**: Draft
**Author**: <!-- NEEDS-INPUT: author -->
**Date**: {YYYY-MM-DD}
**Version**: 1.0
**Target Release**: <!-- NEEDS-INPUT: target release -->

---

## 1. Overview

### 1.1 Problem Statement

{The problem, the people or systems that have it and the reason it matters at this time.}

### 1.2 Proposed Solution

{One paragraph on what the feature builds and how it solves the problem.}

### 1.3 Success Criteria

| Metric | Target | Measurement Method |
|--------|--------|-------------------|
| {metric} | {target} | {how the metric is measured} |

---

## 2. Background & Research

### 2.1 Market Context

{Trends and market facts that drive the work.}

### 2.2 User Research

{Interviews, support tickets, surveys or usage data that inform the requirements.}

### 2.3 Competitive Analysis

| Capability | {Competitor 1} | {Competitor 2} | {Our Product} | {Proposed} |
|------------|---------------|---------------|---------------|------------|
| {capability} | {status} | {status} | {current state} | {planned state} |

### 2.4 Technical Research

{Existing code, earlier PRDs, feasibility findings and research documents that bear on the design.}

---

## 3. Requirements

### 3.1 User Personas

| Persona | Role | Key Need | Priority |
|---------|------|----------|----------|
| {persona} | {role} | {need} | {P0, P1 or P2} |

### 3.2 Functional Requirements

| ID | Requirement | Priority | Acceptance Criteria |
|----|------------|----------|-------------------|
| FR-001 | {requirement} | {P0, P1 or P2} | {criteria that decide pass or fail} |

**Priority definitions:**
- **P0**: Must have for launch. The feature is incomplete without it.
- **P1**: Should have for launch. The feature loses much of its value without it.
- **P2**: Nice to have. The feature can ship without it.

### 3.3 Non-Functional Requirements

| ID | Requirement | Target | Measurement |
|----|------------|--------|-------------|
| NFR-001 | Performance | {target} | {how the target is measured} |
| NFR-002 | Security | {target} | {how the target is measured} |
| NFR-003 | Compatibility | {target} | {how the target is measured} |

### 3.4 Out of Scope

| Item | Why Out of Scope | Future Consideration? |
|------|-----------------|----------------------|
| {item} | {reason} | {yes or no, with the release when yes} |

---

## 4. Architecture & Design

### 4.1 System Architecture

{How the feature fits into the existing system, as a description or a text diagram.}

### 4.2 Component Design

| Component | Responsibility | New or Modified | Dependencies |
|-----------|---------------|-------------|-------------|
| {file or component} | {responsibility} | {New or Modified} | {dependencies} |

### 4.3 Data Model

{Data structures, storage and schemas, with the exact format of each stored file or record.}

### 4.4 Integration Points

{Each existing interface, event, command or setting that the feature connects to.}

---

## 5. Configuration

### 5.1 Configuration Schema

{Each configuration key that the feature adds, with its default and meaning, in the project's configuration format.}

### 5.2 Default Behavior

{The feature's behavior with no configuration and when turned off.}

### 5.3 Migration Path

{How existing users move to the feature, and what stays compatible.}

---

## 6. User Experience

### 6.1 User Flows

**Flow 1: {flow name}**
1. {step}
2. {step}

### 6.2 Error States

| Error Condition | User-Facing Message | Recovery Action |
|----------------|-------------------|-----------------|
| {condition} | {message} | {recovery action} |

### 6.3 Observability

{How the user sees that the feature works, such as a status command, a log or a diagnostic.}

---

## 7. Implementation Plan

### 7.1 Phases

| Phase | Scope | Deliverables | Dependencies | Independently Testable? |
|-------|-------|-------------|-------------|------------------------|
| {phase number} | {scope} | {files or components} | {phases it depends on} | {yes or no} |

### 7.2 File Inventory

**New Files:**

| File | Tier | Purpose |
|------|------|---------|
| {path} | {New, Test or Config} | {purpose} |

**Modified Files:**

| File | Change Summary |
|------|---------------|
| {path} | {change} |

### 7.3 Dependency Graph

{Each phase with the phases it depends on, and the phases that can run in parallel.}

---

## 8. Testing Strategy

### 8.1 Test Framework

{The test framework, the folder that holds the tests and the command that runs them.}

### 8.2 Test Categories

| Category | What It Tests | Location | Run Frequency |
|----------|--------------|----------|---------------|
| Unit | {scope} | {path} | Every change |
| Integration | {scope} | {path} | Every change |
| Manual or end-to-end | {scope} | {instructions} | Pre-release |

### 8.3 Key Test Cases

| ID | Test | Input | Expected Output | Priority |
|----|------|-------|----------------|----------|
| TC-001 | {test name} | {input} | {expected output} | {P0, P1 or P2} |

### 8.4 Performance Tests

| Test | Target | Measurement |
|------|--------|-------------|
| {operation} | {target} | {how the target is measured} |

---

## 9. Security & Compliance

### 9.1 Security Considerations

| Threat | Risk | Mitigation |
|--------|------|------------|
| {threat} | {High, Medium or Low} | {mitigation} |

### 9.2 Compliance Impact

| Framework | Requirement | How This Feature Addresses It |
|-----------|------------|------------------------------|
| {framework} | {requirement} | {how the feature meets it} |

---

## 10. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation | Owner |
|------|-----------|--------|------------|-------|
| {risk} | {H, M or L} | {H, M or L} | {mitigation} | {owner} |

---

## 11. Open Questions

| # | Question | Impact if Unresolved | Proposed Resolution | Status |
|---|---------|---------------------|--------------------|--------|
| 1 | {question} | {impact} | {proposed resolution} | {Open or Resolved} |

---

## 12. Appendix

### 12.1 Glossary

| Term | Definition |
|------|-----------|
| {term} | {definition} |

### 12.2 References

| Document | Location | Relevance |
|----------|----------|-----------|
| {document} | {path} | {relevance} |

### 12.3 Change Log

| Date | Version | Author | Changes |
|------|---------|--------|---------|
| {YYYY-MM-DD} | 1.0 | <!-- NEEDS-INPUT: author --> | First draft |
````

## Values

| Placeholder | Value |
|-------------|-------|
| `{PRD title}` | The PRD title from Step 4 |
| `{YYYY-MM-DD}` | Today's date, such as `2026-11-29` |

Each other placeholder in braces stands for the content that its words describe. Fill it by the rules in `section-guide.md`. Add a row to the functional requirements table for each requirement, numbered `FR-002`, `FR-003` and so on. Add a row to the non-functional requirements table for each further constraint, numbered from `NFR-004`. Add a flow, a phase or a test case in the same way.
