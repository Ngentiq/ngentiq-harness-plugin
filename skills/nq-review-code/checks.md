<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Review checks

Each check has one severity and one category. A finding takes the severity and the category of the check that raised it. The review fails on any finding with the severity `critical` or `error`.

## Standards checks

These checks test each file against the rules in the project's standards.

| Check | Fails on | Severity | Category |
|-------|----------|----------|----------|
| Required rule | A line that breaks a rule worded as a must, such as with "must", "never" or "always" | error | standards-violation |
| Preferred rule | A line that departs from a rule worded as a preference, such as with "should" or "prefer" | warning | minor-deviation |

A rule with neither kind of wording counts as a required rule.

## General checks

These checks run on every file in the file list.

| Check | Fails on | Severity | Category |
|-------|----------|----------|----------|
| Security | Input that reaches a query, a shell command, a file path or rendered HTML without validation or escaping, a secret in the code, or a missing access check | critical | security |
| Data loss | A write, delete or migration that can destroy data with no guard | critical | data-loss |
| Crash | An unhandled error, a null dereference or an out-of-range access on a reachable path | critical | crash |
| Logic bug | Code that gives a wrong result for an input it accepts | error | logic-bug |
| Swallowed error | An error that the code catches and drops with no log, no return value and no rethrow | error | logic-bug |
| Resource leak | A file, connection or lock that some path leaves open | error | logic-bug |
| Complexity | A function with more than one job, or nesting deeper than three levels | warning | complexity |
| Dead code | Unreachable code, commented-out code, or an unused import, variable or function | warning | dead-code |
| Comment | A comment in a code file that the comment rule below does not keep | warning | comment |
| Untested behaviour | A source file whose change touches a behaviour, with no changed test file that reaches it, by the untested behaviour rule below | warning | untested-behaviour |

An observation that fails no check gets the severity `info` and the category `observation`. An `info` finding never fails the review.

## Comment rule

The comment check covers code files only, and skips Markdown and other prose files. It keeps a comment of one of these kinds:

1. A licence or legal header.
2. A note on behaviour that an outside tool, file format or protocol forces on the code.
3. A formatter or lint directive that turns no rule off.
4. A suppression of a rule at one site, with its reason on the same line or the line above.
5. A doc comment on a public interface.
6. A link to an issue or a specification for a constraint that the code cannot express.

The comment rule keeps no history marker and no banner. The fault of a comment finding names one action:

| Action | When |
|--------|------|
| `DELETE` | Neither `ENCODE` nor `RESHAPE` applies. |
| `ENCODE` | The comment states a constraint that a type, a test or a lint check can hold. |
| `RESHAPE` | The comment explains surprising code. The finding names the symbol or the lines to change. |

`ENCODE` applies first, and `RESHAPE` applies second. `DELETE` applies only when neither of them applies.

A comment rule in the project's standards replaces this comment rule. A comment that breaks the project's comment rule fails a standards check.

## Untested behaviour rule

The untested behaviour check runs in a diff mode only, because the paths mode shows no change. It covers each source file in the file list. `test-patterns.md` in the folder of `nq-generate-tests` defines a behaviour in its sections "What gets a test" and "What gets no test", and it says when a test file reaches a source file. Step 3 names that file by its path.

A file in the file list is a source file unless one of these holds:

- It is a test file. A test file is a file that the project's test command collects as a test. Its name or folder shows it, such as `parser.test.ts`, `parser.spec.js`, `parser_test.go`, `test_parser.py` or a file under `tests/`.
- It is not source code. Such a file is generated code, a configuration file, a type definition file, documentation, data, an image or a file under a path in `.gitignore`.

Decide each source file in these three steps, in this order.

1. Decide whether the change touches a behaviour. The change touches a behaviour when a line it adds or changes takes part in a behaviour of "What gets a test". It touches none when every such line falls under "What gets no test", such as a type, a constant, a renamed name, a moved function with its results kept or a function that passes its arguments on. In doubt, the change touches a behaviour. A change that touches no behaviour raises no finding.
2. List the test files that reach the source file. Search for the importers of the source file, step by step.
3. The check fails when no test file that reaches the source file is in the file list.

The check raises at most one finding per source file, at the first added or changed line that takes part in a behaviour. The fault names that behaviour and ends with `no test reaches the file` or with `the tests that reach the file did not change`. The confidence is `possible` when the doubt sentence of step 1 decided, and `likely` in every other case.

The check asks for no test file per source file. One test at the public interface of a module covers every source file of the module that it reaches.

## Confidence

| Confidence | When |
|------------|------|
| `confirmed` | The file alone shows the fault. |
| `likely` | The fault depends on a caller or an input that the files point to. |
| `possible` | The files leave the fault in doubt, such as whether a comment is one of the kept kinds. |
