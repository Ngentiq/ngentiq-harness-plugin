<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Architecture checks

Each check has one severity and one category. A finding takes the severity and the category of the check that raised it. The check fails on any finding with the severity `error`.

## Rule checks

These checks test each import in scope against the architecture rules that the project documents.

| Check | Fails on | Severity | Category |
|-------|----------|----------|----------|
| Layer boundary | An import from a file in one layer into a layer that the rules do not allow for it, or into an outside package that the rules forbid for it | error | layer-boundary |
| Import direction | An import that runs against a direction the rules set, such as a lower layer that imports a higher one | error | import-direction |
| Module ownership | An import of a module's internal file from outside that module, or a use of an interface or outside service that the rules give to another module | error | module-ownership |
| Preferred rule | An import that departs from an architecture rule worded as a preference, such as with "should" or "prefer" | warning | minor-deviation |

A rule worded as a must, such as with "must", "never" or "always", is a required rule. A rule with neither kind of wording counts as a required rule. A broken required rule raises the check of its kind. A broken preference raises the preferred rule check. An import that a rule accepts as an exception raises no finding.

## Graph checks

| Check | Fails on | Severity | Category |
|-------|----------|----------|----------|
| New cycle | A cycle that Step 5 of `SKILL.md` counts as new | error | cycle |
| New dependency | In a diff mode, an added import that breaks no rule and links two modules. It applies only when no other file of the importing module imports the target module. A text search of the files of the importing module shows whether another file imports the target module. | warning | new-dependency |
| Existing cycle | A cycle that existed before the change, by Step 5 of `SKILL.md` | info | cycle |
| Unmapped file | A file in the file list that no layer or module in the rules covers. It applies only when the project documents architecture rules. | info | unmapped |

An `info` finding never fails the check.

## Import forms

The table gives the import lines of some common languages as examples. The skill reads the import lines of any other language whose import syntax it knows. A source file in a language whose import lines the skill cannot read is set aside.

| Language | Import lines |
|----------|--------------|
| JavaScript and TypeScript | `import ... from "x"`, `export ... from "x"`, `require("x")`, `import("x")` |
| Python | `import x`, `from x import y` |
| C# | `using X;` |
| Go | `import "x"` and the lines of an `import ( ... )` block |
| Java and Kotlin | `import x.y.Z` |
| Rust | `use crate::x`, `mod x;` |
| C and C++ | `#include "x"` |

## Confidence

| Confidence | When |
|------------|------|
| `confirmed` | The import resolves to a file or package, and the rules name the layer or module of both ends. |
| `likely` | The import resolves only through an alias in the project's configuration. Or a rule names a layer by a loose pattern, such as a folder name that occurs at more than one depth. |
| `possible` | The import is unresolved, such as one whose target the code builds at run time. |
