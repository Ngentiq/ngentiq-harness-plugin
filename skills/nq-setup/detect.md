<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Detection rules

Step 2 detects each key of the key set by the rules below. A key whose rule finds nothing has no value. Run each command from the project root, one command per Bash call.

## Folders left out

A folder is left out of every search when its name starts with `.` or is `node_modules`, `vendor`, `dist`, `build`, `target`, `bin` or `obj`. Files inside a left-out folder count for no rule.

## Manifest files

A manifest file is one of `package.json`, `tsconfig.json`, `pyproject.toml`, `setup.py`, `requirements.txt`, `go.mod`, `Cargo.toml`, `pom.xml`, `build.gradle`, `build.gradle.kts`, `Gemfile`, `composer.json`, or a file whose name ends in `.csproj`.

## project.name

Read the root `package.json`. Its `name`, when it is a non-empty string, is the value with the source `package.json`. Without it, the last part of the project root path is the value with the source `folder name`.

## project.default_branch

Run this command with one Bash call. It lists each of three refs that exists, one per line, and exits 0 in a git repository whether or not any exists:

```
git for-each-ref --format="%(refname) %(symref)" refs/remotes/origin/HEAD refs/heads/main refs/heads/master
```

The first row below that matches a line of the output sets the value, with the source `git`.

| Line of the output | Branch name |
|--------------------|-------------|
| `refs/remotes/origin/HEAD refs/remotes/origin/{name}` | `{name}`, the branch that the remote names as its default |
| `refs/heads/main` | `main` |
| `refs/heads/master` | `master` |

When no row matches, run `git branch --show-current`. Its output is the value when it is not empty. A project where neither command gives a branch name has no value, and so has a folder that is no git repository, where the first command fails. Run no other git command for this key.

## git.protected_branches

The value is a list with one entry, the default branch, with the source `default branch`. The default branch is the value of `project.default_branch`: the one detected above when that key is in the key set, and otherwise the one the file holds. A project with no default branch has no value for this key.

The user may give other branches in Step 4.

## project.test_command

Look in the sources below, in this order. The first source that has a test command sets the value. A missing file has no test command.

| Source | Test command | Value |
|--------|--------------|-------|
| `package.json` | A script in `scripts` named `test` whose text does not hold `no test specified` | `npm test` |
| `Makefile` | A target named `test`, which is a line that starts with `test:` | `make test` |
| `CLAUDE.md` | A command in a section whose heading holds the word "test" | The command text |
| `CONTRIBUTING.md` | A command in a section whose heading holds the word "test" | The command text |
| `README.md` | A command in a section whose heading holds the word "test" | The command text |

Read each file at the project root. The source of the value is the file name.

## verification.check_commands

Look in the sources below, in this order. The first source that has a typecheck command sets the value. A missing file has no typecheck command.

| Source | Typecheck command | Value |
|--------|-------------------|-------|
| `package.json` | A script in `scripts` named `typecheck` | `npm run typecheck` |
| `Makefile` | A target named `typecheck`, which is a line that starts with `typecheck:` | `make typecheck` |

Read each file at the project root. The source of the value is the file name.

The value is one check command with the name `typecheck` and the command from the table. A project where neither source has a typecheck command has no value for this key.

The rule reads files only. `nq-setup` never runs the command.

## verification.fix_severity

The value is `error` or `warning`. It is the lowest severity of finding that `nq-work` fixes. Step 7 of the `nq-work` skill gives the findings that each value covers. Step 1 of `nq-setup` names that file by its path.

The rule recommends `warning` for a new codebase, where each fix is cheap and no finding is left to pile up, and `error` for an established one. It reads the age and the size of the codebase from git.

Run these two commands, one Bash call each. Both exit 0 in a git repository, with or without a commit. The first fails in a folder that is no git repository, and the rule then leaves out the second:

```
git rev-list --count --all
```

```
git log --all --before="90 days ago" --max-count=1 --format=%cs
```

The first prints the number of commits, `{commits}`. The second prints the date of one commit that is older than 90 days, or nothing when no commit is that old. The first row below that matches sets the value.

| What the commands print | Value | Source |
|-------------------------|-------|--------|
| A first command that fails | `warning` | `no git history` |
| `{commits}` under 200 | `warning` | `commit count {commits}` |
| Nothing from the second command | `warning` | `no commit older than 90 days` |
| Any other output | `error` | `commit count {commits}, oldest commit over 90 days old` |

The value is a recommendation. The user may give the other value in Step 4.

## monorepo.subprojects

List the manifest files one or two levels below the project root. Each folder that holds one is an offered sub-project. Its path is the folder relative to the project root, written with `/` and with no leading `./` or trailing `/`. Its name is the `name` in its `package.json` when that is a non-empty string, and the folder's last part otherwise. A folder inside an offered sub-project is not offered.

Offered sub-projects are never a detected value. The key has no value until the user takes sub-projects in Step 4.

## project.type

In an edit where the file holds `monorepo.subprojects` with at least one entry, the value is `monorepo` with the source `.ngentiq/config.yml`.

Otherwise the value is `monorepo` when the user took at least one sub-project in Step 4, and `single` before that. The source is `sub-projects` or `no sub-projects`.
