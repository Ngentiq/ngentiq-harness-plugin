<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Status result layout

Step 5 prints the result in this layout:

```
ngentiq harness status

System
| Item | Value |
|------|-------|
| Name | {name} |
| Version | {version} |
| Project | {project} |

Checks
| Check | Status | Detail |
|-------|--------|--------|
| Version | {status} | {detail} |
| Node | {status} | {detail} |
| Configuration | {status} | {detail} |
| Lint gate | {status} | {detail} |
| Protected branches | {status} | {detail} |
| Branch | {status} | {detail} |

Issues
- {check} {status}: {fix}

Next: {next}
```

## Values

| Placeholder | Value |
|-------------|-------|
| `{name}` | The `{name}` from Step 1 |
| `{version}` | The `version` from Step 1, or `unknown` when the Version check is `FAIL` |
| `{project}` | The project name from Step 3 |
| `{status}` | The status of the check: `OK`, `WARN` or `FAIL` |
| `{detail}` | The detail of the check from its step |
| `{check}` | The name of a check that is `WARN` or `FAIL`, as in the Check column |
| `{fix}` | The fix for that check and its detail, from the first row of the table below that matches |
| `{next}` | The command of the first issue, from the Next command column. The first issue is the first `FAIL` check in table order, or the first `WARN` check when no check is `FAIL`. |

## Fixes

| Check | Detail | Fix | Next command |
|-------|--------|-----|--------------|
| Version | any | Reinstall the ngentiq plugin. | `none` |
| Node | `node not found` or below 20 | Install node 20 or higher. | `node --version` |
| Node | `not checked` | Allow `node --version` and run /nq-status again. | `/nq-status` |
| Configuration | `no .ngentiq/config.yml, run /nq-setup` | Run /nq-setup to write the configuration file. | `/nq-setup` |
| Configuration | an `INVALID` line | Correct the key that the line names in `.ngentiq/config.yml`. | `/nq-status` |
| Configuration | `not checked` while the Node check is `FAIL` | Install node 20 or higher. | `node --version` |
| Configuration | `not checked` after a program that did not start | Reinstall the ngentiq plugin. | `none` |
| Configuration | `not checked` after a denied run or any other exit | Allow the check program and run /nq-status again. | `/nq-status` |
| Lint gate | any | Run /nq-setup-lint to register a lint command. | `/nq-setup-lint` |
| Protected branches | any | Run /nq-setup to list the branches that no agent may push to. Until then the guard protects main and master only. | `/nq-setup` |
| Branch | `not checked` | Allow `git ls-remote`, check the connection to the remote and run /nq-status again. | `/nq-status` |
| Branch | the upstream holds commits that the branch lacks | Bring the remote's commits into the branch before more work starts on it. | `git pull --ff-only` |

## Sections to leave out

- When no check is `WARN` or `FAIL`, print `Issues: none` in place of the Issues list and `Next: none` in place of the Next line.

The verdict line ends the output.
