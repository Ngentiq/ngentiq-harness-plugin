<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Section guide

Each row gives the source of a PRD section and the rules for its content. The sources are the user's description and answers from Step 1, the project documents from Step 2 and the code findings from Step 3.

| Section | Source | Content rules |
|---------|--------|---------------|
| 1.1 Problem Statement | Description, answers and code gaps | State the problem in at least two sentences. Name each current limit that the code shows. |
| 1.2 Proposed Solution | Description and code findings | Describe a concrete approach. Name each existing pattern that the approach follows. |
| 1.3 Success Criteria | The functional requirements | Give each criterion a specific metric or observable outcome, a target and a measurement method. Write "page load under 2 seconds at the 95th percentile" in place of "faster pages". |
| 2.1 Market Context | Description and answers | Most internal features have no market context. Write `Not applicable to this feature.` unless the user gave market facts. |
| 2.2 User Research | Description and answers | Give the research that the user named. With none, write `Not applicable to this feature.` |
| 2.3 Competitive Analysis | Description and answers | Fill the table only from comparisons that the user gave. With none, write `Not applicable to this feature.` |
| 2.4 Technical Research | Project documents, earlier PRDs and code findings | Name the existing code, earlier PRDs and standards that bear on the feature, each by path. |
| 3.1 User Personas | Answers about users | Give each person or system from Step 1 a role and a need. |
| 3.2 Functional Requirements | Description, answers and code findings | Give each requirement an ID, a priority and acceptance criteria that decide pass or fail. Number the IDs `FR-001`, `FR-002` and so on. Derive each requirement from the description, an answer or a need that the code shows. |
| 3.3 Non-Functional Requirements | Code findings and project documents | State each performance, security and compatibility constraint that the code or the documents set, with a target. |
| 3.4 Out of Scope | Answers about scope | List what the PRD does not cover, or state that nothing is out of scope. |
| 4.1 System Architecture | Code findings | Describe where the feature sits among the real modules and layers. |
| 4.2 Component Design | Code findings | Name each real file or component with its responsibility. Mark a file that the feature creates as New. |
| 4.3 Data Model | Code findings | Give the exact format of each stored record or file that the feature adds or changes. |
| 4.4 Integration Points | Code findings | Name each existing interface, event, command or setting that the feature uses. |
| 5.1 Configuration Schema | Code findings and project documents | Give each new key with its default, in the format of the project's existing configuration. For a feature with no new key, write `Not applicable to this feature.` |
| 5.2 Default Behavior | Code findings | State what the feature does with no configuration. |
| 5.3 Migration Path | Code findings | State what changes for existing users and what stays compatible. For a feature with no existing users, write `Not applicable to this feature.` |
| 6.1 User Flows | Description and existing commands or screens | Write each main flow as numbered steps in the style of the existing features. |
| 6.2 Error States | Code findings | Give each error condition with its message and recovery action. |
| 6.3 Observability | Code findings | State how the user sees that the feature works. |
| 7.1 Phases | Code findings | Give each phase its scope and concrete deliverables, with the real paths. |
| 7.2 File Inventory | Code findings | List each new and each modified file by its real path, or state why the feature changes no file. |
| 7.3 Dependency Graph | 7.1 Phases | State which phase depends on which, in plain words or a text diagram. |
| 8.1 Test Framework | Code findings and testing documents | Name the project's test framework, test folder and test command. |
| 8.2 Test Categories | Code findings | Give the real test folder for each category. |
| 8.3 Key Test Cases | The functional requirements | Give at least one test case for each P0 requirement. |
| 8.4 Performance Tests | The non-functional requirements | Give a test for each performance target, or write `Not applicable to this feature.` |
| 9.1 Security Considerations | Code findings | List the real threats that the feature adds. For a feature with no security effect, write `Not applicable to this feature.` Invent no threat. |
| 9.2 Compliance Impact | Description and answers | Fill the table only from frameworks that the user or the project documents name. With none, write `Not applicable to this feature.` |
| 10. Risks & Mitigations | Every step | List the real risks found, such as an integration conflict, a breaking change or a hard part of the build. |
| 11. Open Questions | Every step | List each question that the code could not answer, with a proposed resolution. Give each question with no proposed resolution a `NEEDS-INPUT` marker. |
| 12.1 Glossary | The PRD | Define each term that the PRD uses in a special sense. |
| 12.2 References | Steps 2 and 3 | List each file, document and PRD that the PRD cites, by path. |
| 12.3 Change Log | The header | Write one row for the first draft. |

## Markers

| Marker | Use |
|--------|-----|
| `<!-- ASSUMPTION: {assumption} -->` | Put it right after content that neither the user nor a read of the code confirmed. `{assumption}` names the unconfirmed content and the person who can confirm it. |
| `<!-- NEEDS-INPUT: {what is missing} -->` | Put it in place of a value that only the user can supply. `{what is missing}` names the value or asks the question. |
