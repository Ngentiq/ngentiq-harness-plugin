<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Test patterns

These patterns say what gets a test, at which level, and how a test changes with the code. `nq-generate-tests`, the agents of `nq-work` and the untested behaviour check of `nq-review-code` follow them.

The project's own rules come first. When `standards/testing.md` at the project root, or a testing section of the project's `CLAUDE.md`, says something else on a point, that file wins on that point. These patterns fill every point the project leaves open.

## What gets a test

A test states one behaviour. A behaviour is a result that a user or a caller of the code can observe:

- a business rule, such as "an order over the credit limit is refused"
- a calculation or a decision with more than one outcome
- a change of state, such as a record that is saved, moved or deleted
- an error that a caller sees, with its condition
- a contract at a boundary, such as the shape of a response or the text of a query

Each behaviour gets one test per distinct outcome. Two inputs that take the same path to the same kind of result are one outcome. A rule with a limit also gets one test at the limit itself, because the requirement says on which side the limit falls.

## What gets no test

Write no test for any of these, and name each one with its reason in the result:

- a getter, a setter, a constant, a type or a function that only passes its arguments on
- code of a framework or a library that the project did not write
- generated code and configuration
- a behaviour that an existing test already states at the same level or a higher one
- a behaviour with no expected value from outside the code, as the Expected values section defines it
- a behaviour whose test would need setup that is wide, slow or likely to break on an unrelated change

No test is better than a test that states nothing. A count of tests and a coverage number are no reason to write one.

## Levels

Pick the level of a behaviour from the first row below that fits it.

| Level | Fits | The test |
|-------|------|----------|
| Business logic | A rule that one module owns | Calls the public interface of that module and reads the result or the state. The module's own collaborators run for real |
| Integration | A behaviour that exists only where the project's code meets a dependency it manages, such as its own database, its file storage, its message queue or its own HTTP routes | Runs against the real dependency, or the test instance of it that the project already has. It states the contract: what is stored, read, sent or returned |
| UI | A behaviour that a person sees or triggers on a screen | Renders the screen or the component, acts as the person acts, and reads what the person would read: text, roles, labels and state. It names no internal state of a component. Calls to a server are answered at the network boundary |
| Method | A rule that lives whole in one function with many input cases, such as a parser, a calculation or a sort | Calls that function with a table of cases |

A rule belongs at the public interface of the module that owns it. Go up to the Integration level only when the behaviour does not exist below it. Go down to the Method level only when the rule lives whole in one function. A project with no way to run a level, such as no test database or no tool that renders a screen, gets no test at that level. Name the behaviour as not tested, with that reason.

An end-to-end test drives the whole running application. Write one only where the project already has such tests, and only for a path whose failure stops the person's main task.

## Dependencies

| Dependency | In a test |
|------------|-----------|
| A module, class or function of the project | Real |
| A dependency that the project manages and can run in a test, such as its own database | Real, at the Integration level. At the Business logic level, the project's own in-memory stand-in when it has one |
| A system that the project does not control, such as a payment service, an email service or another team's API | Replaced at the boundary where the project calls it |
| The clock and random values | Fixed by the means the project already has |

Replace nothing else. A test never replaces a collaborator inside the module it tests. A test checks that a call happened only when that call to an outside system is the behaviour, such as "a refund sends one request to the payment service".

## Expected values

Each expected value comes from outside the code under test: a requirement, the documentation, a comment that states the rule, or an example worked by hand. Never take an expected value from a run of the code, and never compute it in the test the way the code computes it. Beside a value from a worked example, a short comment gives the working.

## Two questions for each test

Answer both before a test is kept.

1. Which fault in the code would make this test fail? A test with no such fault states nothing. Leave it out.
2. Would the test still pass after a change that keeps every result and moves the code around inside? A test that would fail is tied to the way the code is written. Rewrite it against the public interface, or leave it out.

## Names and layout

The name of a test states the behaviour in the words of the project's domain, such as "refuses an order over the credit limit". It names no function and no internal step. Group the tests by behaviour. The file name, the location, the structure, the assertions and the setup follow the project's existing tests.

## Keeping tests current

A change to the code and the change to its tests go in the same commit.

| The change | The tests |
|------------|-----------|
| A new behaviour | A new test for each outcome |
| A behaviour whose result changes | The existing test changes to the new expected value. The value comes from the new requirement |
| A behaviour that is removed | Its test is deleted |
| Code that moves or is rewritten with every result kept | No test changes. A test that has to change here is tied to the way the code is written, and it is rewritten against the public interface |
| A fault that is fixed | First a test that fails because of the fault, at the lowest level that shows it. Then the fix |
| A test at a higher level that now states what lower tests state | The lower tests that add nothing are deleted |

Never weaken an assertion to make a test pass, and never change an expected value to match what the code returns. A test that fails against a correct requirement shows a fault in the code.

## When a test reaches a source file

A test file reaches a source file when it imports the source file, or imports a file of the project that imports it, through at most three such steps.

A test file also reaches a source file when its name holds the source file's name without its extension.
