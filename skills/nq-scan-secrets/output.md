<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# Scanner output

## Lines

The scanner prints one line per finding and then one summary line. On exit 2 it prints an error line and, for a bad argument, its usage to the standard error.

| Line | Form |
|------|------|
| Finding | `{file}:{line}  [{detector}]  {masked value}` |
| Summary | `Secret scan ({mode}): {n} finding(s), {n} suppressed, {n} allowed, {n} file(s) scanned.` |
| Summary in range mode | `Secret scan (range {base-id}..{head-id}): {n} finding(s), {n} suppressed, {n} allowed, {n} file(s) scanned, {n} commit(s).` |
| Error | `secret-scan: {reason}` |

In the summary line, `{mode}` is `staged` or `paths`. With `--json`, the report holds `mode`, `findings` and `counts`. In range mode it also holds `range`, an object with the keys `base` and `head`. Each finding holds `file`, `line`, `pattern` and `masked`, where `pattern` is the detector name. The `counts` object holds `findings`, `suppressed`, `allowed` and `scanned`, and `commits` in range mode.

## Detectors

| Detector | Matches |
|----------|---------|
| `private_key_header` | A `-----BEGIN ... PRIVATE KEY-----` header line |
| `web_token` | Three dot-joined segments, where the first two start with `eyJ` |
| `cloud_access_key` | `AKIA` or `ASIA` followed by 16 capital letters or digits |
| `source_host_token` | `ghp_` or `ghs_` followed by at least 36 letters, digits or underscores |
| `secret_assignment` | A name such as `password`, `secret`, `token` or `api_key`, then `:` or `=`, then a literal value of at least 8 characters. The value counts as literal by the rules under Literal values |
| `high_entropy` | A quoted value of at least 40 characters with at least 3.5 bits of entropy per character, assigned to a name that holds `key`, `token`, `secret`, `password`, `passwd`, `cred` or `auth` |

An email address is not a finding.

## Literal values

A `secret_assignment` value is literal unless one of these holds:

- It is a placeholder: `<name>`, `${name}`, `$(command)`, `{{name}}`, `%NAME%` or `$NAME` in capital letters, such as `<password>` or `${API_TOKEN}`. The placeholder is the whole value, or a `;`, `,`, `&`, `)`, `]`, `}` or `/` follows it, as in `Password=<password>;Database=app`.
- It is in a code file, such as `.ts`, `.tsx`, `.js`, `.cs`, `.java`, `.go` or `.py`, has no opening quote, and stands outside a string and outside a comment. Such a value is an identifier, a call or another expression, such as `textOf(data, 'newPassword')` or `cancellationToken`. A value that starts with a digit is a number and stays literal.
- It is in a code file, inside a string, and is an interpolation such as `{login.AccessToken}`, with the same rule for what may follow it.
- It is in a code file, is quoted, and is a field name or a route. A field name is one of the words `password`, `passwd`, `secret`, `token` and `key`, such as `'password'`. A route starts with `/`, holds only lowercase letters, `-`, `_`, `/` and `.`, and ends in one of those words, such as `"/connect/token"`.

A comment starts at `//`, at `/*`, or at a `#` that starts the line or follows a space. A line whose first character after its leading spaces is `*` is a comment. In a string, a backslash escapes the next character, except in a C# verbatim string such as `@"C:\temp\"`, where `""` is the escaped quote.

The scanner reads one line at a time, so a line inside a string or a comment that started on an earlier line counts as code. A quote inside a regular expression literal, such as `/"/`, counts as the start of a string.

In any other file, such as `.env`, `.json`, `.yml` or `.md`, every value that is no placeholder is literal.

## Masking

The scanner masks one value from each match. For `secret_assignment`, that value is the match without the name, the `:` or `=` and an opening quote. For `high_entropy`, it is the text between the quotes. For every other detector, it is the whole match.

A masked value shows at most the first 4 characters of that value, then `...` and `(length {n})`. A value of 4 characters or fewer shows one asterisk per character, then `(length {n})`. The JSON report masks values the same way.

## Suppression

A line that holds `nq-secret-ok` reports none of its matches. The scanner adds 1 to the suppressed count for each such line that has a match.

In range mode, a commit of the range cannot change without a rewrite of history. So a line that an earlier commit added without the marker reports nothing when the head commit's copy of the same file holds a line that starts with the flagged line, then a space and later the marker, and holds no copy of the flagged line without the marker. Leading and trailing spaces do not count. To clear such a line, add the marker to it in a new commit. A flagged line that a later commit removes is still reported, because the earlier commit still holds it. So is a flagged line in a file that git cannot read at the head. The scanner adds 1 to the suppressed count for each cleared line.

## Allow list

A file that cannot hold a comment, such as a JSON file, cannot hold the marker. A reviewed line in such a file goes on the allow list, the key `secret_scan.allow` of `.ngentiq/config.yml` at the root of the repository. Each entry names a file by its path from the repository root and the exact text of the flagged line, without its leading and trailing spaces. In this example, `<dev password>` stands for the value that the file holds:

```yaml
secret_scan:
  allow:
    - file: src/Api/appsettings.Development.json
      line: '"Default": "Host=127.0.0.1;Username=postgres;Password=<dev password>;Database=app_dev"'
```

A flagged line reports nothing when an entry names its file and its text is exactly the entry's line. A changed value, a changed line or another file is still reported. An entry takes no pattern and no wildcard. Write the line in single quotes, so that YAML keeps its text unchanged, and write a `'` in it as `''`.

The line in `.ngentiq/config.yml` that quotes an entry, such as `line: '...'`, holds the flagged text too. That line reports nothing when its value, read as YAML, is exactly an entry's line. Every other flagged line of the file is still reported.

Each mode reads the allow list from the copy that it scans. Range mode reads `.ngentiq/config.yml` as the head commit holds it, staged mode reads the staged copy, and paths mode reads the file on disk. So in range mode an entry counts only once a commit adds it, and a reviewer of the branch sees it. A copy that git cannot show has no allow list. In paths mode, the allow list is that of the repository the scan runs in, and a file's path is taken from that repository's root.

The scanner adds 1 to the allowed count for each line the allow list clears, apart from the suppressed count, so a reviewer sees how many lines the list cleared. A line that holds the marker counts as suppressed even when an entry names it. These stop the scan with exit 2: a configuration file that cannot be read, is not valid YAML or is not a mapping, a `secret_scan` that is not a mapping or holds a key other than `allow`, an allow list that is not a list, and an entry without a file or a line. The scan of a folder outside a git repository reads no allow list.

## What the scanner skips

- In staged and range mode, every line that the change does not add.
- In range mode, a finding with the same file, line, detector and masked value as an earlier one.
- A lock file, such as `package-lock.json`, `yarn.lock` or `Cargo.lock`.
- A file whose extension marks it as binary, such as `.png`, `.zip` or `.woff`.
- A file that holds a zero byte, and a binary file in a diff.
- In paths mode, the folders `node_modules`, `.git`, `dist`, `build`, `coverage` and `.next` below a given folder.
- In paths mode, a symbolic link below a given folder.
