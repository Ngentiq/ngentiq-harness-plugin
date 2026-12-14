<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Commit checks

## Default format

A commit subject has a type, an optional scope in parentheses, an optional `!` that marks a breaking change, a colon and a space, and then a short summary. `feat(auth): add a login flow` is an example. A body is optional and follows the subject after one blank line.

The allowed types are `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore` and `revert`. A type that a recent commit subject in the default format uses is allowed too.

## Message checks

| Check | Passes when | Severity on failure |
|-------|-------------|---------------------|
| Format | The subject follows the default format | `error` |
| Type | The type is an allowed type | `error` |
| Scope | The scope is absent or matches a directory or module in `git ls-files` or a recent commit subject | `warning` |
| Summary length | The summary has 10 to 72 characters | `error` under 10, `warning` over 72 |
| Summary case | The summary starts with a lowercase letter | `warning` |
| Summary punctuation | The summary does not end with a period | `warning` |
| Body separation | A blank line separates the subject from the body | `error` |
| Body line length | No body line has more than 100 characters | `warning` |

A body check is `n/a` when the message has no body.

## File checks

| Check | Passes when | Severity on failure |
|-------|-------------|---------------------|
| Scope alignment | The files lie in the area that the scope of the message names | `warning` |
| Mixed concerns | The files belong to one change, such as feature code without unrelated configuration | `warning` |
| Sensitive files | No file can hold a secret, such as a `.env` file, a credentials file or a private key | `critical` |
| Large binary | No binary file is over 1 MB, by the size in bytes that the command in the Sizes column of Step 4 in `SKILL.md` prints | `warning` |
| Generated files | No file lies in a generated or vendored directory, such as build output or `node_modules/` | `warning` |
| Test coverage | A `feat` or `fix` commit includes a test file | `info` |

The scope alignment check is `n/a` when the message has no scope.
