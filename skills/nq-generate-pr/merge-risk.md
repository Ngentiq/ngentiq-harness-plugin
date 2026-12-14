<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Merge risk

Step 5 of `nq-generate-pr` fills the Merge risk section by this file. The section states a door, a blast radius and the notes. The door says whether a revert can undo the merged change. A two-way door can, and a one-way door cannot. The blast radius is the files outside the change that import a file the change touches, or that name a type it declares where an import names a whole namespace.

## Door

Facts in the commits and the diff decide the door, never a judgment. The door is one-way when a row below holds, and two-way otherwise. Check every row, and record each fact that holds with its file or its commit.

| Fact | What to record |
|------|----------------|
| A changed migration has no revert step | The migration file |
| The skill cannot tell whether a changed migration has a revert step | The migration file, with the words `revert step not found` |
| A changed migration holds `DROP`, `DELETE` or `TRUNCATE`, with or without a revert step | The migration file and the word it holds |
| A commit marks a breaking change, with `!` in its subject or a body line that starts with `BREAKING CHANGE:` | The commit's short hash and subject |
| The change is of a kind that one of the project's instruction files lists as one-way | The kind, and the file and line that list it |

A migration is a file with `migration` or `migrate` in the name of one of its folders, in any case, such as `db/migrate/`, `migrations/` or `Migrations/`. A changed migration is one that the diff adds or changes. A deleted migration is a deleted file, which the Notes section covers.

Read each changed migration as the head holds it, with `git show {head-id}:{path}`. A revert step is one of these:

- A function or method named `down` in the migration, in any case.
- A paired file beside it. That is a file in the same folder whose name is the migration's name with `down` or `rollback` in place of `up`, or with `down` or `rollback` added, such as `004_orders.down.sql` beside `004_orders.up.sql`. List the folder with `git ls-tree --name-only {head-id} {folder}/`.

`DROP`, `DELETE` and `TRUNCATE` count as whole words, in any case, anywhere in the migration, its revert step included.

The project's instruction files are `{root}/CLAUDE.md` and each file in `{root}/standards/`. A file that does not exist lists nothing. A kind of change counts only when the file names it as one-way or as a change that a revert cannot undo.

## Blast radius

A changed source file is a file of the stat output that holds code and is no test file. Documentation, configuration and data files are no source files.

For each changed source file, find the files that import it. `{stem}` is the file's name without its extension. Run `git grep -n -I -F -e '{stem}' {head-id} -- .`, which prints each line of the head's tracked files that holds `{stem}`. Exit code 1 from that command means no line. Keep a line only when it imports the changed source file: an `import`, `require`, `from`, `use`, `using` or `include` line whose path or module resolves to that file. In a language whose import names a module and no file, such as a Python module or a Go package, keep a line that imports the module that the changed source file declares.

A namespace import, such as `using` in C#, `open` in F# or `Imports` in Visual Basic, names every file of the namespace, and a file in the same namespace needs no import at all. So for a changed source file in such a language, keep no import line. Keep instead a line in another file that names a type the changed file declares, as a whole word. Run `git grep -n -I -w -F -e '{type}' {head-id} -- .` once for each such type, where `{type}` is the type's name without generic arguments. No compiler resolves these names, so a file that names another type of the same name counts too. Record the language of each changed file that this rule applies to.

The blast radius is each file with a kept line, less every file of the stat output. It goes one step out, so a file that imports an importer adds nothing. Count each file once. Print the count, and then at most ten paths in the order of their names.

## Notes

A note is one of the facts below, when the commits or the diff show it. A revert undoes each of them, so none changes the door.

- a deleted file or a renamed file
- a change to a dependency manifest or a lock file
- a binary file in the diff
