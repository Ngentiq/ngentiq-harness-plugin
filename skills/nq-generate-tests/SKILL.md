---
name: nq-generate-tests
description: Write tests for the behaviour of source files that lack them, at the level each behaviour needs, in the style of the project's existing tests, and run them.
when_to_use: Load it for a request for tests or for source code whose behaviour has no test, and send the restructuring of code with tests to nq-refactor.
argument-hint: "[<path> ...]"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-generate-tests

This skill writes tests for the behaviour of source files, and it writes no test per function. It lists the behaviours that a user or a caller can observe, picks a level for each one, and leaves out each behaviour that needs no test, with the reason. It writes the tests in the style of the project's existing tests and runs them with the project's test command. The skill never changes a source file under test.

**Arguments**: $ARGUMENTS

Each argument is the path of a source file or a directory. With no argument, Step 1 looks for every source file that no test reaches.

## Prerequisites

1. Each path in `$ARGUMENTS` names a file or a directory in the project. Otherwise stop and print the block below. Print `Verdict: ERROR (target not found)` after the `ERROR:` text.

```
ERROR: Could not find "{path}" in the project.

Usage: /nq-generate-tests [<path> ...]

Examples:
  /nq-generate-tests src/billing/
  /nq-generate-tests src/auth/middleware.ts
  /nq-generate-tests
```

## Steps

### Step 1: Resolve the targets

A target is a source file whose behaviour the run reads. With paths in `$ARGUMENTS`, the targets are the named files and the source files under each named directory. With an empty `$ARGUMENTS`, list the project's source files. Leave out generated code, configuration files, type definition files, test files and files under a path in `.gitignore`.

Read the section "When a test reaches a source file" of `${CLAUDE_SKILL_DIR}/test-patterns.md`. With an empty `$ARGUMENTS`, the targets are the source files that no test file reaches. Print them as a list and ask the user to confirm or narrow the list. Wait for the answer, and drop each target the user removes. When the user gives no answer, stop and print `ERROR: The target list was not confirmed.` Print `Verdict: ERROR (targets not confirmed)` after the `ERROR:` text.

With paths in `$ARGUMENTS`, a target that a test file reaches stays a target. Step 3 leaves out each of its behaviours that an existing test states.

When no target remains, print `No source file without tests was found.` and stop. Print `Verdict: ERROR (no target without tests)` after that line.

Done when the target list is final, or the run has stopped.

### Step 2: Find the testing setup and the patterns

Read `${CLAUDE_SKILL_DIR}/test-patterns.md` in full. It gives what gets a test, the levels, the rule on dependencies, the origin of expected values, the two questions for each test and the rule on names. Then read `standards/testing.md` and `CLAUDE.md` at the project root when they exist. The patterns say which file wins where one of them says something else.

Read `project.test_command` of `.ngentiq/config.yml` when the file exists. Read the package manifest, such as `package.json`, `pyproject.toml`, `go.mod` or a `.csproj` file. Read up to three existing test files, and choose the ones closest to the targets. Record the testing setup from these files in the table below. Take each item from the first source in its row that gives it.

| Item | Where to find it |
|------|------------------|
| Test command | `project.test_command`, then `standards/testing.md`, then a section on testing in `CLAUDE.md`, then a test script in the package manifest, such as the `test` script that `npm test` runs |
| Framework | `standards/testing.md`, then `CLAUDE.md`, then the test dependency in the package manifest, then a runner built into the language that the test command names, such as `node --test` or `go test` |
| File name and location | `standards/testing.md`, then the existing test files, such as `parser.test.ts` beside `parser.ts` or `tests/test_parser.py` |
| Structure, assertions and setup | `standards/testing.md`, then the existing test files |
| Levels the project can run | `standards/testing.md`, then the existing test files and the package manifest. A level counts when the project has a test at it or the means to run one, such as a test database for the Integration level or a tool that renders a screen for the UI level |
| Stand-ins the project has | The existing test files, such as an in-memory store or a fixed clock |

Fill each gap by the rules below.

- With no existing test file, follow the common conventions of the framework. Print `The project has no tests, so the new tests follow the common conventions of {framework}.` The Business logic level and the Method level then count as levels the project can run.
- With no framework in any of its sources, ask the user which framework the project uses, and wait for the answer. When the user names none, stop and print `ERROR: The project has no test framework.` Print `Verdict: ERROR (no test framework)` after the `ERROR:` text.
- With no test command, ask the user for the test command, and wait for the answer. When the user gives none, mark the test command absent and go on to Step 3.

Done when each item of the table has a value or the test command is marked absent, or the run has stopped.

### Step 3: List the behaviours

Read each target in full. Read the code that calls it when the target alone does not show what a user or a caller observes. List each behaviour of the targets, as "What gets a test" in the patterns defines a behaviour. One behaviour may span several targets, and then it is listed once.

For each behaviour, record these items:

- the behaviour in one sentence, in the words of the project's domain
- its outcomes, each of which gets one test
- its level, from the first row of the Levels table in the patterns that fits
- the public interface that the test calls, such as an exported function, a route or a rendered screen
- each dependency and whether it runs for real or is replaced, by the Dependencies table in the patterns
- the origin of each expected value: a requirement, the documentation, a comment in the code or an example worked by hand
- the fault that the test would catch, which answers the first of the two questions in the patterns

When the user's request describes a bug in a target, record the bug as a behaviour. Its test fails against the current code.

Move a behaviour to the not-tested list, with its reason, when one of these holds:

| What holds | Reason |
|------------|--------|
| A row of "What gets no test" in the patterns fits it | That row, such as `passes its arguments on` or `existing test states it` |
| No expected value has an origin outside the code | `no expected value from outside the code` |
| Its level is not among the levels the project can run | `the project cannot run {level} tests` |
| No fault would make its test fail | `no fault to catch` |

Done when each behaviour has its record or sits in the not-tested list with its reason.

### Step 4: Show the test plan

Print the test plan in this layout:

```
Test plan

| Behaviour | Level | Called through | Tests |
|-----------|-------|----------------|-------|
| {behaviour} | {level} | {public interface} | {count of outcomes} |

Not tested
| Behaviour or code | Reason |
|-------------------|--------|
| {behaviour or code} | {reason} |
```

When the plan holds no behaviour, go to Step 7. That run ends with `Verdict: ERROR (no test written)`.

When the `AskUserQuestion` tool is available, ask one question, "Write the tests of this plan?", with the options below. Without the tool, go to Step 5 with the plan as it stands.

| Option | Action |
|--------|--------|
| Write these tests | Go to Step 5. |
| Change the plan | Ask the user what to change. Move, add or drop behaviours as the answer says, by the rules of Step 3, and show the plan again. |
| Stop | Write nothing. Go to Step 7 with `Verdict: ERROR (stopped)`. A declined question counts as this option. |

Done when the user chose to write or to stop, or the run has gone on without the tool.

### Step 5: Write the test files

Write the tests with the Write tool. Group them by behaviour, in one test file per public interface that the plan names. Name and place each test file by the naming and location of Step 2, so that the test command collects it. Give each test file these parts:

1. An import of the public interface and of the framework.
2. One test per outcome of each behaviour, under a name that states the behaviour in the words of the project's domain.
3. The real collaborators of the code under test, and a replacement only for a dependency that the Dependencies table in the patterns lets a test replace. Use a stand-in that the project has before writing a new one.
4. The structure, assertion style and setup of Step 2.

Take each expected value from its origin in Step 3, never from a run of the target or a copy of the target's output, and never compute it the way the target computes it. Beside an expected value from a worked example, write a short comment with the working. Assert on what a caller or a user can observe. Assert that a call happened only when that call to an outside system is the behaviour.

Before a test is kept, answer the second question of the patterns: would the test still pass after a change that keeps every result and moves the code around inside? When it would not, rewrite the test against the public interface. When that is not possible, leave the test out and move its behaviour to the not-tested list with the reason `tied to the way the code is written`.

Never write over a file that existed before the run. When the path of a new test file already exists, give the new file the next free name in the project's naming, such as `orders.rules.test.ts` beside `orders.test.ts`. When the project's naming allows no second file, move the file's behaviours to the not-tested list with the reason `test file path taken`.

A run that writes no test file goes from Step 5 to Step 7. That run ends with `Verdict: ERROR (no test written)`.

Done when each behaviour of the plan has its tests in a written test file or sits in the not-tested list.

### Step 6: Run the new tests

When the test command is marked absent, run nothing. Give each test file the status `Not run (no test command)` and go to Step 7.

Otherwise run the test command once per test file, with the path of the test file in the form the framework accepts. Each run asks the user for permission unless the project already allows the test command. When the user or the permission system denies a run, give that test file the status `Not run (run denied)`. Sort each failing test into one of these kinds.

- **Generation error.** The test cannot load or set up, such as after a syntax error, a wrong import path or a type mismatch. Fix the test file with Edit and run it again, at most twice more. The fix goes only into the test file that this run created. A fix never changes an expected value to the output of the target.
- **Possible bug.** The test runs, and the target gives a result other than the expected value. A test of a bug from Step 3 counts here. Keep the test unchanged and run it no more.

A test file with a possible bug has the status `Fail (possible bug)`. A test file with a generation error after the second retry has the status `Fail`, and stays in the project. A test file with every test passing has the status `Pass`.

Done when each test file has the status `Pass`, `Fail`, `Fail (possible bug)` or `Not run` with its reason.

### Step 7: Print the results

Print the results in this layout:

```
Test generation complete

| Behaviour | Level | Test file | Tests | Status |
|-----------|-------|-----------|-------|--------|
| {behaviour} | {level} | {test file} | {count} | {status of the test file} |

Not tested
| Behaviour or code | Reason |
|-------------------|--------|
| {behaviour or code} | {reason} |

Failing tests
| Test file | Test | Cause |
|-----------|------|-------|
| {test file} | {test name} | {generation error or possible bug, with the failure message} |
```

Leave out the first table when no test file was written. Leave out the Not tested table when the not-tested list is empty. Leave out the Failing tests table when no test failed. End the output with the verdict line.

Done when the layout is printed and the verdict line ends the output.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | The run wrote at least one test file, and each test file has the status `Pass`. |
| `FAIL` | At least one test file has the status `Fail` or `Fail (possible bug)`. The counts go in parentheses, such as `FAIL (2 failing tests, 1 possible bug)`. |
| `ERROR` | One of these holds: a failed prerequisite, `no target without tests` or `targets not confirmed` from Step 1, `no test framework` from Step 2, `stopped` from Step 4, `no test written` from Step 4 or Step 5, or a `Not run` status with no `Fail` status. The reason goes in parentheses, such as `ERROR (tests not run)`. A failed prerequisite prints this line after its `ERROR:` text. |

## Constraints

- **New test files only.** Write only new test files. Change no source file under test, no existing test file and no package manifest.
- **Behaviour, not functions.** Write a test for a behaviour that a user or a caller can observe. Write no test because a function, a class or a file has none.
- **No test for its own sake.** A behaviour of the not-tested list gets no test. Name it with its reason. A count of tests and a coverage number are no reason to write a test.
- **Real collaborators.** Replace only a dependency that the patterns let a test replace.
- **No installs.** Install no framework and no dependency. A level that the project cannot run gets no test.
- **Expected values from their origin.** Take each expected value from a requirement, the documentation, a comment in the code or a worked example, never from the output of the target.
- **One framework.** Use the project's framework in every test file, and mix in no second framework.
- **Possible bugs stay visible.** Leave a test that shows a possible bug unchanged. The user decides the fix to the target.
