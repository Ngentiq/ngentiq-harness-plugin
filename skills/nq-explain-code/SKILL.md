---
name: nq-explain-code
description: Explain the purpose, design, relationships and key patterns of a file or module.
when_to_use: Load it for a question about the workings of a file or module, or about its dependents, and use nq-review-code to judge code against the project's standards.
argument-hint: "<file-path-or-module-name>"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-explain-code

This skill takes a file, a directory or a module name and prints an explanation of its purpose, design, relationships and key patterns. It reads code and prints text. It never writes a file and never reviews the code against standards.

**Arguments**: $ARGUMENTS

## Prerequisites

1. The argument names a target. Otherwise stop and print:

```
ERROR: No target given.

Usage: /nq-explain-code <file-path-or-module-name>

Examples:
  /nq-explain-code src/auth/middleware.ts
  /nq-explain-code AuthService
  /nq-explain-code src/utils/
```

2. The target resolves to files in the project. A file path must name a file that exists. A directory path must name a directory that exists. Search the file names and the file text of the project for a name with no path separator, and match it against file names, classes and modules. Otherwise stop and print:

```
ERROR: Could not find "{target}" in the project.

The search covered:
- File path: {target}
- Module name match: *{target}*

Usage: /nq-explain-code <file-path-or-module-name>

Examples:
  /nq-explain-code src/auth/middleware.ts
  /nq-explain-code AuthService
```

When the name matches more than one target, stop and print the block below. The block lists each match, and the user runs the command again with one of the paths.

```
ERROR: "{target}" matches more than one target in the project.
- {match path}
- {match path}

Usage: /nq-explain-code <file-path-or-module-name>

Examples:
  /nq-explain-code src/auth/middleware.ts
  /nq-explain-code src/auth/AuthService.ts
```

## Steps

### Step 1: Read the target

Read each target file in full, and do not hand the reading to another agent. List the imports, dependencies and exports of each target file. Search the file text of the project for import or require statements that name the target. Each match is a file that depends on the target. Note each configuration, interface and type that the target defines or uses. Note each implementation pattern the code shows, such as a design pattern, error handling or caching.

Done when the imports, exports, dependents and patterns of every target file are collected.

### Step 2: Print the explanation

Print the explanation in the session, in the layout below. Include the `Target files` table only when the target is a directory or has several files.

```
## {target name}

Language: {language}
Files:
- {file path} ({line count} lines)

### Target files

| File | Purpose |
|------|---------|
| {file} | {purpose in one line} |

### Purpose

{What the target does and its role in the system, in two to four plain sentences.}

### Design

{The main classes, functions and exports, what each one does and how they relate. Include any notable data structure or state.}

### Relationships

Depends on ({count} modules):
- `{import path}`: {what the target uses from it}

Depended on by ({count} modules):
- `{file path}`: {how that file uses the target}

### Key patterns

{The implementation choices a developer must know before changing the code, such as design patterns, error handling, performance and security measures. Include only patterns the code has.}
```

Done when the explanation is printed in that layout, with each section filled from the Step 1 notes.

## Constraints

- **Print only.** Write no file. The explanation appears in the session and nowhere else.
- **Facts only.** Describe what the code holds. Suggest no improvement, refactoring or alternative unless the user asks for one.
- **Keep the scope.** Explain only the target. A single file gets an explanation of that file alone, and a directory gets an explanation of its files.
