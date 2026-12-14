<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->
<!-- The notice above belongs to this template file. Leave it out of every file written from it. -->

# Changelog layout

A new `CHANGELOG.md` starts with the file heading below. Each release section follows the file heading, newest first. A section for commits that no tag holds yet is headed `## [Unreleased]` with no date.

The sections inside a release come in the order below. A release leaves out every section that has no entry.

An entry whose subject has a scope takes the scope form `- **{scope}**: {description} ({short hash})` in every section. An entry without a scope takes the plain form `- {description} ({short hash})`.

```markdown
# Changelog

## [{release}] - {date}

### Breaking changes
- {description} ({short hash})

### Added
- {description} ({short hash})

### Fixed
- {description} ({short hash})

### Changed
- {description} ({short hash})

### Documentation
- {description} ({short hash})

### Performance
- {description} ({short hash})

### Tests
- {description} ({short hash})

### Build
- {description} ({short hash})

### Continuous integration
- {description} ({short hash})

### Maintenance
- {description} ({short hash})

### Reverted
- {description} ({short hash})

### Other
- {description} ({short hash})
```

| Placeholder | Value |
|-------------|-------|
| `{release}` | The release name, which is a tag name or `Unreleased` |
| `{date}` | The commit date of the newest commit in the range, as `YYYY-MM-DD` |
| `{description}` | The commit subject after its prefix, or the whole subject when the commit has no known prefix |
| `{scope}` | The word in parentheses after the prefix type |
| `{short hash}` | The commit's short hash |
