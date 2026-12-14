<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Index layout

## PRD folders

A PRD folder is a folder directly under `docs/prd/` with a name of the form `{row number}-{row slug}`. `{row number}` is three digits. List the files that match `docs/prd/*/*`. They are the files of every folder under `docs/prd/`. Keep the folders whose names have that form. The PRD file of a folder is `{row slug}.md` in that folder.

## Rows

Take one row for each PRD folder from its PRD file.

| Field | Source |
|-------|--------|
| `{row number}` | The three digits at the start of the folder name |
| `{row title}` | The text of the PRD file's first-level heading, without the ending `: Product Requirements Document` |
| `{row status}` | The text after `**Status**:` on the first line of the PRD file that starts with it |
| `{row date}` | The text after `**Date**:` on the first line of the PRD file that starts with it |

Trim spaces from each field. A field with no source is `Unknown`. A PRD folder that holds no `{row slug}.md` gets `Unknown` in its title, status and date. Sort the rows by number, and sort rows with the same number by folder name.

## Index

Write `docs/prd/INDEX.md` in the layout below, with one row line for each PRD folder.

````markdown
# PRD index

Each row is one PRD under `docs/prd/`. Edit the PRDs themselves, not this table.

## All PRDs

| # | Title | Status | Date |
|---|-------|--------|------|
| {row number} | {row title} | {row status} | {row date} |
````
