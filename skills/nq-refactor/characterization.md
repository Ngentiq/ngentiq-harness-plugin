<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Characterization tests

A characterization test asserts the code's current output, right or wrong. A behaviour change during the refactor then fails a test.

## The wrong-value technique

Use the wrong-value technique when the current output of a region is unknown.

1. Write a test that calls the region with a concrete input. Make the test assert a value that is surely wrong, such as `"CHARACTERIZE_ME"`.
2. Run the test. Its failure message shows the actual value.
3. Replace the wrong value with the actual value. The test now pins the current behaviour.
4. Repeat for each input class in the checklists below.

Record each value as the code produces it. Never correct a value in the test.

## Test at the boundary

Assert on what a caller can see:

- return values and thrown errors
- stored rows and database state
- emitted payloads, such as wire formats and events
- serialized shapes, such as stored snapshots and cached responses
- ordering and logged side effects that a caller depends on

Assert nothing about the internal structure that the transformations will move, such as a private helper or the field layout of an object. A test on that structure fails because of the refactor itself.

Test a region with no seam through its nearest public caller. Pin output that changes from one call to the next, such as a time stamp or a random value, on its stable parts only.

## Serialized shapes

A reshaped object can serialize differently with no change in logic. Give every serialized shape from Step 4 a test on its real serialized output, such as the exact JSON of a stored snapshot.

## Suspected bugs

Pin a value that looks wrong without correcting it. The test then catches any drift in that value. Never fix the value during the refactor. Add the value with its `file:line` to the suspected bugs in Step 8. The user decides whether to fix it after the refactor.

## Boundaries and partitions

Pin both sides of every rule boundary that a transformation moves, extracts or reshapes:

- a positive case, with an input inside the boundary
- a negative case, with an input just outside the boundary, to catch an off-by-one error
- an equality case, with the exact boundary value

Build the fixtures for a rule that sorts items into buckets as a true partition:

- The parts sum to the whole that the buckets cover.
- Every item falls in exactly one bucket, so no item is counted twice or dropped.
- An item that two rules could match is pinned to the code's chosen bucket. The wrong-value technique finds that bucket.

A fixture set with parts that miss the whole cannot catch a broken sum.
