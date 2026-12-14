---
name: nq-generate-changelog
description: Write one release section of `CHANGELOG.md` from the git history of a ref range, a tag or a date range, sorted into sections by the prefix of each commit subject.
disable-model-invocation: true
argument-hint: "[<from>..<to> | <tag> | --since=<date> --until=<date>]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-generate-changelog

This skill reads the commits of one range and writes them as one release section of `CHANGELOG.md` at the repository root. The prefix of each commit subject, such as `feat` or `fix`, sets the section that the commit lands in. The skill never rewrites the section of an earlier release and never changes source code or git history.

**Arguments**: $ARGUMENTS

| Argument | Meaning |
|----------|---------|
| `<from>..<to>` | The commits after `<from>` up to and including `<to>` |
| `<tag>` | The commits after `<tag>` up to and including `HEAD` |
| `--since=<date>` | The commits made on or after `<date>`, written as `YYYY-MM-DD`. It may be given alone or with `--until` |
| `--until=<date>` | The commits made on or before `<date>`, written as `YYYY-MM-DD`. It may be given alone or with `--since` |
| none | The commits after the latest tag that `HEAD` can reach, up to and including `HEAD`. In a repository with no such tag, the range is every commit |

## Prerequisites

1. The current directory is inside a git repository. Run `git rev-parse --show-toplevel`. The path that the command prints is the repository root `{root}`. When the command fails, stop and print `ERROR: The current directory is not inside a git repository.`
2. The repository has at least one commit. Run `git rev-parse --verify --quiet HEAD`. When the command fails, stop and print `ERROR: The repository has no commits.`
3. The argument has one of the forms in the Arguments table. A date is written as `YYYY-MM-DD`. Otherwise stop and print:

```
ERROR: The argument "{argument}" is not a ref range, a tag or a date range.

Usage: /nq-generate-changelog [<from>..<to> | <tag> | --since=<date> --until=<date>]

Examples:
  /nq-generate-changelog v1.0.0..v1.1.0
  /nq-generate-changelog v1.0.0
  /nq-generate-changelog --since=2026-01-01 --until=2026-02-01
  /nq-generate-changelog
```

4. Each ref in the argument names a commit. Run `git rev-parse --verify --quiet {ref}^{commit}` once for each ref. The `^{commit}` suffix is literal git syntax and no placeholder. When the command fails for a ref, stop and print:

```
ERROR: The ref "{ref}" names no commit in this repository.

Usage: /nq-generate-changelog [<from>..<to> | <tag> | --since=<date> --until=<date>]

Examples:
  /nq-generate-changelog v1.0.0..v1.1.0
  /nq-generate-changelog v1.0.0
  /nq-generate-changelog --since=2026-01-01 --until=2026-02-01
  /nq-generate-changelog
```

## Steps

### Step 1: Resolve the range and the release name

Set the range `{range}` and the release name `{release}` from the argument.

| Argument | `{range}` | `{release}` |
|----------|-----------|-------------|
| `<from>..<to>` | `<from>..<to>` | `<to>` when `<to>` is a tag, otherwise `Unreleased` |
| `<tag>` | `<tag>..HEAD` | `Unreleased` |
| A date flag | The date flags as the user typed them | `Unreleased` |
| none | `{latest tag}..HEAD`, or `HEAD` when the repository has no reachable tag | `Unreleased` |

Run `git rev-parse --verify --quiet refs/tags/<to>` to check whether `<to>` is a tag. The tag exists when the command succeeds.

With no argument, run `git describe --tags --abbrev=0` to find the latest tag `{latest tag}` that `HEAD` can reach. When the command fails, the repository has no reachable tag.

Done when `{range}` and `{release}` are set.

### Step 2: Read the commits

Run `git log --no-merges --format="@@ %h %cs %s%n%b" {range}`. For a date range, run `git log --no-merges {date bounds} --format="@@ %h %cs %s%n%b"`. `{date bounds}` holds `"--since=<date> 00:00:00"` when `--since` is given and `"--until=<date> 23:59:59"` when `--until` is given, each with the date of its flag. A date without a time would make git use the current time of day, so these bounds keep every commit of the first and the last day. Each commit starts with a line of `@@`, the short hash, the commit date and the subject. The lines after it, up to the next `@@` line, are the body of the commit.

When the output holds no commit, stop and print:

```
ERROR: The range "{range}" holds no commits.

Usage: /nq-generate-changelog [<from>..<to> | <tag> | --since=<date> --until=<date>]

Examples:
  /nq-generate-changelog v1.0.0..v1.1.0
  /nq-generate-changelog v1.0.0
  /nq-generate-changelog --since=2026-01-01 --until=2026-02-01
  /nq-generate-changelog
```

The release date `{date}` is the commit date of the first commit in the output, which is the newest commit.

Done when every commit of the range has its short hash, date, subject and body recorded, or when the run has stopped.

### Step 3: Sort the commits into sections

Leave out each commit whose subject starts with `fixup!`, `squash!` or the word `wip` in any case. Record the short hash, subject and reason of each commit left out for Step 5. When this leaves out every commit of the range, stop before Step 4 and print the same `ERROR:` block as Step 2.

A known prefix is a type from the table below at the start of the subject, in any case. An optional scope in parentheses and an optional `!` may follow the type, and a colon and a space end the prefix. In `feat(auth)!: add tokens`, the type is `feat` and the scope is `auth`. The description of that subject is `add tokens`.

| Type | Section |
|------|---------|
| `feat` | Added |
| `fix` | Fixed |
| `refactor` | Changed |
| `style` | Changed |
| `docs` | Documentation |
| `perf` | Performance |
| `test` | Tests |
| `build` | Build |
| `ci` | Continuous integration |
| `chore` | Maintenance |
| `revert` | Reverted |

A commit is a breaking change when its prefix has `!`. A commit is also a breaking change when a line of its body starts with `BREAKING CHANGE:`. A breaking change goes in Breaking changes and not in the section of its type. A commit with no known prefix goes in Other. Its description is the whole subject. Infer no section from the content of a commit.

Done when every commit is either left out with its reason or has a section, a description and a scope when the prefix has one, or when the run has stopped.

### Step 4: Write the release section

Read `${CLAUDE_SKILL_DIR}/changelog-template.md` in full. Build the release section in its layout from the sections of Step 3. Leave out each section with no entry. An entry whose subject has a scope takes the scope form in every section. An entry without a scope takes the plain form. Sort the entries of each section by description, in alphabetical order. Replace each secret value in a subject with the name of the variable or file that holds it.

When `{root}/CHANGELOG.md` does not exist, write it with `Write`. The file holds the file heading of the template and then the release section.

When `{root}/CHANGELOG.md` exists, read it in full and apply the first matching row below with `Edit`.

| The file holds | Action |
|----------------|--------|
| A heading `## [{release}]`, where `{release}` is a tag name | Change nothing. Stop and print `ERROR: CHANGELOG.md already holds the release {release}. Nothing was written.` |
| A heading `## [Unreleased]`, where `{release}` is `Unreleased` | Replace that section, up to the next second-level heading, with the new release section |
| A heading `## [Unreleased]`, where `{release}` is a tag name | Insert the new release section directly after the `Unreleased` section |
| Any other second-level heading | Insert the new release section directly above the first second-level heading |
| No second-level heading | Append the new release section to the end of the file |

Change no line of the file outside the inserted or replaced section.

Done when `{root}/CHANGELOG.md` holds the new release section with every other line unchanged, or when the run has stopped.

### Step 5: Print the result

Print this block. Print the `Left out` table only when Step 3 left out a commit.

```
## Changelog written

- File: CHANGELOG.md
- Release: {release}
- Range: {range}
- Commits in the range: {count}
- Commits left out: {count}
- Breaking changes: {count}
- Commits with no known prefix: {count}

| Section | Entries |
|---------|---------|
| {section} | {count} |

### Left out

| Commit | Subject | Reason |
|--------|---------|--------|
| {short hash} | {subject} | {wip, fixup or squash} |
```

Print one section row for each section that the release section holds, in the order of the template.

Done when the block is printed.

## Constraints

- **Earlier releases stay as written.** The skill changes only the section of `{release}`. It never edits, moves or deletes the section of a tagged release that the file already holds.
- **One file.** The skill writes only `{root}/CHANGELOG.md`. It changes no source code, git history, tag or branch.
- **Sections from prefixes only.** The prefix of the subject sets the section of a commit. A commit with no known prefix goes in Other with no warning.
- **Facts only.** Each entry states what its commit subject states. The changelog holds no judgment, recommendation or severity rating.
- **Same input, same output.** The same range and the same history give the same release section.
- **No attribution.** The changelog names no tool that wrote it.
