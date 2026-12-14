---
name: nq-refactor
description: Restructure existing code in small tested transformations that keep its behaviour.
when_to_use: Load it for a request to extract, move, rename or restructure code with its behaviour kept, and use nq-generate-tests to write tests for code without any.
argument-hint: "<path, symbol or goal>"
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/**) Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/cli/*" *) Skill(ngentiq:*)
---

<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# nq-refactor

This skill restructures the given code and keeps its behaviour. It pins the current behaviour with characterization tests (tests of the code's current output) before the first edit, and it runs the full suite (the project's whole test suite) after each transformation (one named structural change, such as extracting a function). It never changes behaviour, fixes a bug or makes a commit.

**Arguments**: $ARGUMENTS

## Prerequisites

1. `$ARGUMENTS` names a target, which is a path, a symbol or a restructuring goal. Otherwise stop and print the block below. Print `Verdict: ERROR (no target)` after the `ERROR:` text.

```
ERROR: No refactor target specified.

Usage: /nq-refactor <path, symbol or goal>

Examples:
  /nq-refactor src/lib/config-loader.ts
  /nq-refactor parseHeader
  /nq-refactor split the export builder into one module per format
```

## Steps

### Step 1: Resolve the target

Find the code that the target names. In this skill, `{target}` is the text of `$ARGUMENTS`.

| Target | Code it names |
|--------|---------------|
| A path | The file or folder at that path |
| A symbol | The definition of that symbol, found by a search of the project |
| A goal | The files that the goal's change touches, found by reading the code |

A target that matches nothing stops the run. Print `ERROR: Target {target} not found.` and then `Verdict: ERROR (target not found)`.

A target that matches several files or symbols needs a choice. List the matches and ask the user to pick one. Wait for the answer. When the user picks none, print `ERROR: Target {target} matches several places.` and then `Verdict: ERROR (ambiguous target)`.

Done when the target resolves to a known set of files and symbols, or the run has stopped with `Verdict: ERROR`.

### Step 2: Find the test command

Read `project.test_command` of `.ngentiq/config.yml`. When the key is empty or the file is missing, read `CLAUDE.md` at the project root for the command that runs the tests. When `CLAUDE.md` gives none, read the package manifest, such as the `test` script in `package.json`. When neither file gives a test command, ask the user for one. Wait for the answer. When the user gives none, print `ERROR: No test command found.` and then `Verdict: ERROR (no test command)`.

Take a test command that runs the full suite. Never take a command that runs a subset of the tests.

Done when the test command is known, or the run has stopped with `Verdict: ERROR`.

### Step 3: Run the full suite on the current code

Run the test command before any edit. Claude Code asks the user for permission to run the test command unless the project already allows it. A denied test run, in this step or a later one, stops the run. After a denial in Step 6 or Step 7, print the Step 8 block first. Then print `ERROR: The test run was denied.` and `Verdict: ERROR (test run denied)`.

A failing full suite stops the run. A full suite that already fails cannot show the damage of a transformation. Print `ERROR: The full suite fails before any change.` with the names of the failing tests, and then `Verdict: ERROR (suite fails before the change)`.

Done when the full suite passes, or the run has stopped with `Verdict: ERROR`.

### Step 4: List what can observe the change

Read the target and every place that uses it. List each item below with a `file:line` anchor. Make no edit in this step.

| Item | What to list |
|------|--------------|
| Callers and contracts | Every call site, public signature and interface of the target |
| Serialized shapes | Every payload, cached value, stored snapshot or wire format that the target writes or reads. A reshaped object serializes differently, so a stored snapshot can change with no change in logic. |
| Seams | Every place where a test can reach the target's behaviour without an edit to the target, such as a parameter, an injected dependency or a public function |

Done when every caller, serialized shape and seam of the target is listed with a `file:line` anchor.

### Step 5: Plan the transformations

List the transformations in the order of their application, and number them from 1. Name the files that each transformation changes or creates. Keep each transformation small enough for a reader to check by inspection.

A goal that also asks for a behaviour change gets a plan for its structural part only. Name the behaviour change in Step 8 as left to the user.

A target that only a full rewrite can restructure is not a refactor. Print `ERROR: Target {target} needs a rewrite, not a refactor.` and then `Verdict: ERROR (needs a rewrite)`.

Done when every transformation is listed with its number and its files, or the run has stopped with `Verdict: ERROR`.

### Step 6: Pin the current behaviour

Read `${CLAUDE_SKILL_DIR}/characterization.md` in full. Write characterization tests by its rules for every region that a planned transformation touches. Test at the seams from Step 4. Give every serialized shape a test on its real serialized output.

Pin a value that looks wrong without correcting it. Add each such value to the suspected bugs for Step 8.

Run the full suite with the new tests. A new test that fails against the unchanged code recorded the wrong value. Set its expected value to the value that the code produces. Never change the code.

Done when every region in the plan has a characterization test, and the full suite passes with the new tests, or the run has stopped with `Verdict: ERROR`.

### Step 7: Apply the transformations

Apply the planned transformations one at a time, in plan order. Before each transformation, read every file that it will change, and keep the full content of each such file. Move a file by writing the new file and deleting the old file with `rm`. Claude Code asks the user unless the project already allows it. A denied deletion fails the transformation, and the undo below runs. Change a test only to follow a renamed or moved import. Leave its assertions unchanged. After each transformation, run the full suite. A passing full suite lets the next transformation start.

A failing full suite or a denied deletion after transformation `{N}` ends this step, where `{N}` is that transformation's number in the plan. Never fix forward with a second change. Undo transformation `{N}` instead, as follows.

1. Restore every file that transformation `{N}` changed or deleted to the content kept before the transformation, with Write.
2. Delete each file that transformation `{N}` created with `rm`. When Claude Code denies a deletion, list that file for the user to delete.
3. Run the full suite again, and keep its summary line for Step 8.

A full suite that still fails after the undo ends the run with `Verdict: ERROR (suite fails after undo)`. Step 8 prints the failing summary line before that verdict.

Done when every planned transformation is applied with a passing full suite after it, or transformation `{N}` is undone and the full suite rerun.

### Step 8: Print the result

Print this block after Step 7 ends:

```
Refactor of {target}
- Test command: {test command}
- Transformations applied: {applied} of {planned}
- Last full suite result: {the summary line of the last full suite}
- Characterization tests added: {each test file}
- Files changed: {each file}
- Files for the user to delete: {each file, or "none"}
- Suspected bugs: {each value with its file:line, or "none"}
- Behaviour change left to the user: {the change, or "none"}
```

Print the verdict line last.

Done when the block and the verdict line are printed.

## Verdict

End the output with one line:

```
Verdict: {PASS|FAIL|ERROR}
```

| Verdict | Meaning |
|---------|---------|
| `PASS` | Every planned transformation is applied, and the full suite passes after the last one. |
| `FAIL` | A transformation broke the full suite or had a deletion denied, and Step 7 undid it. The line names the transformation, such as `FAIL (transformation 3 broke the full suite)` or `FAIL (transformation 3 deletion denied)`. |
| `ERROR` | The run stopped on an error. The reason goes in parentheses: `no target`, `target not found`, `ambiguous target`, `no test command`, `test run denied`, `suite fails before the change`, `needs a rewrite` or `suite fails after undo`. A failed prerequisite prints this line after its `ERROR:` text. |

## Constraints

- **Behaviour stays.** No transformation changes what the code returns, writes, emits or throws. Pin and report a suspected bug, and never fix it.
- **Tests before edits.** Start no transformation before Step 6 is done.
- **One transformation at a time.** Run the full suite after each transformation, never after a batch of them.
- **No commit.** Run no git command that writes. The user commits the result.
- **Keep the tests.** Leave every characterization test in place at the end of the run.
