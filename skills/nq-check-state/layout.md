<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# State check layout

Step 4 prints the result in this layout:

```
State check: {read} read, {changed} changed, {unread} not read

| Item | Believed | Reads now | Status | Read with |
|------|----------|-----------|--------|-----------|
| {item} | {believed} | {reads now} | {status} | {reading} |

Done since it was last stated
- {item}: {reads now}

Left for you
- {item}: {what is left}

Left for Claude
- {item}: {what is left}

Not read
- {item}: {reason}
```

## Values

| Placeholder | Value |
|-------------|-------|
| `{read}` | The number of items with the status `SAME` or `CHANGED` |
| `{changed}` | The number of items with the status `CHANGED` |
| `{unread}` | The number of items with the status `NOT READ` |
| `{item}` | The item, with its number or its path, such as `Pull request 62` |
| `{believed}` | What Claude believed before the reading, in a few words |
| `{reads now}` | What the reading shows, in a few words. `not read` for a `NOT READ` item |
| `{status}` | `SAME`, `CHANGED` or `NOT READ` |
| `{reading}` | The command or the file that was read, or `none` |
| `{what is left}` | The step that is still open by the reading, and who takes it |
| `{reason}` | Why the item was not read: no source, a denied command or no connection |

## The four lists

| List | Holds |
|------|-------|
| Done since it was last stated | Each `CHANGED` item whose reading shows a step as taken |
| Left for you | Each item that the reading shows as open and that the person was to act on |
| Left for Claude | Each item that the reading shows as open and that Claude was to act on, and each step that a `CHANGED` item frees for Claude |
| Not read | Each `NOT READ` item |

## Sections to leave out

- A list with no entry is printed as its heading with `: none`, such as `Left for you: none`.
- With an empty list of items, print only `State check: nothing to read`.
