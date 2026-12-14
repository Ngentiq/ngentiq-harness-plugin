<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->
<!-- The notice above belongs to this template file. Leave it out of every file written from it. -->

# Agent file layout

The agent file is `.claude/agents/{name}.md`. It holds YAML frontmatter and then the body sections, in the order below.

## Frontmatter

```yaml
---
name: {name}
description: "{when Claude should hand work to the agent}"
tools: {tool names separated by commas}
model: {model}
---
```

| Key | Present | What it holds |
|-----|---------|---------------|
| `name` | always | The agent name, in lowercase letters, digits and hyphens. It equals the file name without `.md`. |
| `description` | always | When Claude should hand work to the agent, in one or two sentences on one line, in double quotes. Inside the quotes, each `"` is written as `\"` and each `\` as `\\`. Claude reads this text to choose the agent for a task. |
| `tools` | only when the user limits the agent to a list of tools | Tool names separated by commas, such as `Read, Edit, Write`. Each item is a tool name alone. Without this key, the agent has every tool. |
| `model` | only when the user names a model | The model name the user gave, such as `sonnet`. |

The frontmatter holds no other key.

## Body

| Section | What it holds |
|---------|---------------|
| `## Role` | Two or three paragraphs. They state the agent's main task and the work the agent does not do. They also say how the agent checks its own output. |
| `## Domain knowledge` | The languages, frameworks and conventions of the agent's work, in the fixed text below. |
| `## Output format` | What the agent produces, written for its role. |
| `## Return format` | What the agent hands back to the caller, in the fixed text below. |

### Fixed text of Domain knowledge

`{language list}` and `{framework list}` are the user's languages and frameworks joined by a comma and a space, or `none` when the user named none.

```markdown
## Domain knowledge

### Project context

- Languages: {language list}
- Frameworks: {framework list}
- Conventions: Fill in the project's conventions for this work.

### Framework documentation

Fill in the paths of the framework documents this agent needs.
```

### Fixed text of Return format

The words in braces inside this block stay in the agent file as written. The agent fills them in each return.

````markdown
## Return format

Every return starts with COMPLETE, FAILED, BLOCKED or NEED-INPUT and stays under 200 tokens.

```
COMPLETE: {task}
Output: {the file path or a short account of the result}
```

```
FAILED: {task}
Reason: {why the work failed}
```

```
BLOCKED: {task}
Reason: {the denied call or missing access that stopped the work}
```

```
NEED-INPUT: {task}
Question: {the ruling the agent needs, which it never guesses}
```
````

## Checks

A created agent file follows this layout when all of these hold:

- Its frontmatter keys are a subset of `name`, `description`, `tools` and `model`, in that order, and `name` and `description` are present.
- `name` equals the file name without `.md`.
- `tools` is present exactly when the user gave a list of tools.
- `model` is present exactly when the user named a model.
- `description` is one or two sentences in double quotes on one line, and says when Claude should hand work to the agent.
- Its second-level headings are `Role`, `Domain knowledge`, `Output format` and `Return format`, in that order.
- Domain knowledge and Return format match their fixed text, with `{language list}` and `{framework list}` filled in.
- No text in braces is left outside the Return format block.
- The file names no tool that wrote it and holds no em dash and no en dash.
