// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import fs from 'node:fs';
import path from 'node:path';
import { gitRead } from './git-read.js';
import { DETECTORS, DETECTOR_ORDER } from './pii-patterns.js';
export const SUPPRESS_MARKER = 'nq-secret-ok';
export const HIGH_ENTROPY_MIN_LENGTH = 40;
export const HIGH_ENTROPY_MIN_BITS = 3.5;
// The name must start at a name boundary and each run around the keyword is bounded, so a long line
// that repeats a keyword is matched in linear time.
const HIGH_ENTROPY_ASSIGNMENT = /(?<![A-Za-z0-9_-])[A-Za-z0-9_-]{0,64}(?:key|token|secret|password|passwd|cred|auth)[A-Za-z0-9_-]{0,64}\s*[:=]\s*['"]([A-Za-z0-9+/=_-]+)['"]/i;
const PATTERN_DETECTORS = DETECTOR_ORDER.filter((id) => id !== 'email');
export const SECRET_DETECTOR_ORDER = [...PATTERN_DETECTORS, 'high_entropy'];
export const SKIPPED_FOLDERS = new Set([
    'node_modules',
    '.git',
    'dist',
    'build',
    'coverage',
    '.next',
]);
export const LOCK_FILES = new Set([
    'package-lock.json',
    'npm-shrinkwrap.json',
    'yarn.lock',
    'pnpm-lock.yaml',
    'bun.lockb',
    'composer.lock',
    'Gemfile.lock',
    'poetry.lock',
    'Cargo.lock',
]);
export const BINARY_EXTENSIONS = new Set([
    '.png', '.jpg', '.jpeg', '.gif', '.bmp', '.ico', '.webp', '.pdf',
    '.zip', '.gz', '.tar', '.tgz', '.bz2', '.xz', '.7z', '.rar',
    '.exe', '.dll', '.so', '.dylib', '.bin', '.o', '.a', '.class', '.jar', '.wasm', '.node',
    '.woff', '.woff2', '.ttf', '.eot', '.otf',
    '.mp3', '.mp4', '.mov', '.avi', '.wav', '.flac',
]);
const DIFF_FLAGS = [
    '--no-color',
    '--no-ext-diff',
    '--no-textconv',
    '--no-renames',
    '--no-relative',
    '--text',
    '-U0',
    '--src-prefix=a/',
    '--dst-prefix=b/',
];
const COMMIT_ID = /^[0-9a-f]{40}([0-9a-f]{24})?$/;
// In these languages a value with no quotes is an identifier, a call or another expression, never literal text.
const CODE_EXTENSIONS = new Set([
    '.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs',
    '.cs', '.fs', '.vb', '.java', '.kt', '.scala', '.go', '.rs', '.swift', '.dart',
    '.py', '.rb', '.php', '.c', '.h', '.cc', '.cpp', '.hpp',
]);
const QUOTES = ['"', "'", '`'];
// A placeholder is the whole value, or is followed by a separator such as the ; of a connection string.
const PLACEHOLDER = /^(?:<[^<>\s]+>|\$\{[^}]*\}|\$\([^)]*\)|\{\{[^}]*\}\}|%[A-Za-z_]+%|\$[A-Z_][A-Z0-9_]*)(?=$|[;,&)\]}/])/;
// An interpolation such as {login.AccessToken} inside a string of code.
const CODE_PLACEHOLDER = /^\{[A-Za-z_][\w.]*\}(?=$|[;,&)\]}/])/;
// No identifier starts with a digit, so such a value is a number.
const UNQUOTED_NUMBER = /^[0-9]/;
const NAME_WORDS = new Set(['password', 'passwd', 'secret', 'token', 'key']);
export function maskSecret(value) {
    const visible = Math.min(4, Math.floor(value.length / 4));
    const shown = value.length <= 4 ? '*'.repeat(value.length) : `${value.slice(0, visible)}...`;
    return `${shown} (length ${value.length})`;
}
export function shannonEntropy(value) {
    if (value.length === 0)
        return 0;
    const counts = new Map();
    for (const char of value)
        counts.set(char, (counts.get(char) ?? 0) + 1);
    let bits = 0;
    for (const count of counts.values()) {
        const p = count / value.length;
        bits -= p * Math.log2(p);
    }
    return bits;
}
function patternFor(id) {
    const base = id === 'high_entropy' ? HIGH_ENTROPY_ASSIGNMENT : DETECTORS[id].pattern;
    const flags = base.flags.includes('g') ? base.flags : `${base.flags}g`;
    return new RegExp(base.source, flags);
}
// Reads a line of code once from left to right, so each match of the line costs only the text since the last one.
// The matches of one pattern come in order of their index.
function contextReader(text) {
    let position = 0;
    let open = null;
    // In a C# verbatim string, @"...", a backslash is plain text and "" is a quote.
    let verbatim = false;
    let comment = /^\s*\*/.test(text);
    return (index) => {
        for (; position < index && !comment; position++) {
            const char = text[position];
            if (open !== null) {
                if (verbatim && char === '"' && text[position + 1] === '"')
                    position++;
                else if (!verbatim && char === '\\')
                    position++;
                else if (char === open)
                    open = null;
            }
            else if (QUOTES.includes(char)) {
                open = char;
                verbatim = char === '"' && /@\$?$/.test(text.slice(Math.max(0, position - 2), position));
            }
            else if (char === '/' && (text[position + 1] === '/' || text[position + 1] === '*'))
                comment = true;
            else if (char === '#' && (position === 0 || /\s/.test(text[position - 1])))
                comment = true;
        }
        if (comment)
            return 'comment';
        return open === null ? 'code' : 'string';
    };
}
// A field name such as 'password', or a route such as "/connect/token", holds no secret.
function isNameOfASecret(value) {
    if (NAME_WORDS.has(value))
        return true;
    const parts = value.split('/');
    return /^\/[a-z/._-]+$/.test(value) && NAME_WORDS.has(parts[parts.length - 1]);
}
function isLiteralValue(file, match, value, contextOf) {
    if (PLACEHOLDER.test(value))
        return false;
    if (!CODE_EXTENSIONS.has(path.extname(file).toLowerCase()))
        return true;
    const context = contextOf(match.index ?? 0);
    if (QUOTES.includes((match[1] ?? '').slice(-1)))
        return !isNameOfASecret(value);
    if (context === 'comment')
        return true;
    if (context === 'string')
        return !CODE_PLACEHOLDER.test(value);
    return UNQUOTED_NUMBER.test(value);
}
function hitFor(id, match, file, contextOf) {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    if (id === 'secret_assignment') {
        const value = match[0].slice((match[1] ?? '').length);
        return isLiteralValue(file, match, value, contextOf) ? { start, end, value } : null;
    }
    if (id === 'high_entropy') {
        const value = match[1] ?? '';
        if (value.length < HIGH_ENTROPY_MIN_LENGTH || shannonEntropy(value) < HIGH_ENTROPY_MIN_BITS)
            return null;
        return { start, end, value };
    }
    return { start, end, value: match[0] };
}
function lineFindings(file, line, text) {
    const findings = [];
    const claimed = [];
    for (const id of SECRET_DETECTOR_ORDER) {
        const regex = patternFor(id);
        const contextOf = contextReader(text);
        for (const match of text.matchAll(regex)) {
            const hit = hitFor(id, match, file, contextOf);
            if (hit === null)
                continue;
            if (claimed.some(([s, e]) => hit.start < e && hit.end > s))
                continue;
            claimed.push([hit.start, hit.end]);
            findings.push({ file, line, detector: id, masked: maskSecret(hit.value) });
        }
    }
    return findings;
}
class Tally {
    isCleared;
    isAllowed;
    findings = [];
    suppressed = 0;
    allowed = 0;
    constructor(isCleared = () => false, isAllowed = () => false) {
        this.isCleared = isCleared;
        this.isAllowed = isAllowed;
    }
    addLine(file, line, text) {
        const found = lineFindings(file, line, text);
        if (found.length === 0)
            return;
        if (text.includes(SUPPRESS_MARKER) || this.isCleared(file, text))
            this.suppressed++;
        else if (this.isAllowed(file, text))
            this.allowed++;
        else
            this.findings.push(...found);
    }
}
export function scanText(file, content) {
    const tally = new Tally();
    content.split('\n').forEach((text, index) => tally.addLine(file, index + 1, text));
    return { findings: tally.findings, suppressed: tally.suppressed };
}
function isBinaryName(file) {
    return BINARY_EXTENSIONS.has(path.extname(file).toLowerCase());
}
function isSkippedFile(file) {
    return isBinaryName(file) || LOCK_FILES.has(path.basename(file));
}
function collectFiles(entry, out, isRoot) {
    const stat = isRoot ? fs.statSync(entry) : fs.lstatSync(entry);
    if (stat.isSymbolicLink())
        return;
    if (stat.isDirectory()) {
        if (!isRoot && SKIPPED_FOLDERS.has(path.basename(entry)))
            return;
        for (const name of fs.readdirSync(entry).sort())
            collectFiles(path.join(entry, name), out, false);
        return;
    }
    if (stat.isFile() && !isSkippedFile(entry))
        out.push(entry);
}
function errorMessage(error) {
    return error instanceof Error ? error.message : String(error);
}
export function scanPaths(paths, isAllowed) {
    for (const root of paths) {
        if (!fs.existsSync(root))
            return { ok: false, error: `path does not exist: ${root}` };
    }
    const files = [];
    const tally = new Tally(undefined, isAllowed);
    let scanned = 0;
    try {
        for (const root of paths)
            collectFiles(root, files, true);
        for (const file of files) {
            const buffer = fs.readFileSync(file);
            if (buffer.includes(0))
                continue;
            scanned++;
            buffer
                .toString('utf8')
                .split('\n')
                .forEach((text, index) => tally.addLine(file, index + 1, text));
        }
    }
    catch (error) {
        return { ok: false, error: errorMessage(error) };
    }
    return { ok: true, findings: tally.findings, suppressed: tally.suppressed, allowed: tally.allowed, scanned };
}
const C_ESCAPES = {
    a: 7, b: 8, t: 9, n: 10, v: 11, f: 12, r: 13, '"': 34, '\\': 92,
};
function unquoteGitPath(raw) {
    if (!raw.startsWith('"') || !raw.endsWith('"'))
        return raw;
    const bytes = [];
    const body = raw.slice(1, -1);
    for (let i = 0; i < body.length; i++) {
        const char = body[i];
        if (char !== '\\') {
            bytes.push(...Buffer.from(char, 'utf8'));
            continue;
        }
        const octal = /^[0-7]{3}/.exec(body.slice(i + 1));
        if (octal) {
            bytes.push(parseInt(octal[0], 8));
            i += 3;
            continue;
        }
        const next = body[i + 1] ?? '';
        bytes.push(C_ESCAPES[next] ?? next.charCodeAt(0));
        i += 1;
    }
    return Buffer.from(bytes).toString('utf8');
}
function newFilePath(header) {
    const raw = unquoteGitPath(header.slice(4).replace(/\t$/, ''));
    if (raw === '/dev/null')
        return null;
    return raw.startsWith('b/') ? raw.slice(2) : raw;
}
export function scanDiff(diff, isCleared, isAllowed) {
    const tally = new Tally(isCleared, isAllowed);
    let scanned = 0;
    let file = null;
    let inHunk = false;
    let line = 0;
    let pending = [];
    let binary = false;
    let columns = 1;
    const openHunk = (header) => {
        inHunk = true;
        columns = (/^@+/.exec(header)?.[0].length ?? 2) - 1;
        line = Number(/\+(\d+)/.exec(header)?.[1] ?? 0);
    };
    const closeFile = () => {
        if (file !== null && !binary && !isSkippedFile(file)) {
            scanned++;
            for (const [number, text] of pending)
                tally.addLine(file, number, text);
        }
        file = null;
        pending = [];
        binary = false;
        inHunk = false;
    };
    for (const raw of diff.split('\n')) {
        if (raw.startsWith('diff ')) {
            closeFile();
            continue;
        }
        if (!inHunk) {
            if (raw.startsWith('+++ '))
                file = newFilePath(raw);
            else if (raw.startsWith('Binary files '))
                binary = true;
            else if (raw.startsWith('@@'))
                openHunk(raw);
            continue;
        }
        if (raw.startsWith('@@')) {
            openHunk(raw);
            continue;
        }
        // A merge diff has one mark column per parent. A line is in the result when no column removes it,
        // and new to the commit only when every column marks it added.
        const marks = raw.slice(0, columns);
        if (marks.length < columns || !/^[+ ]+$/.test(marks))
            continue;
        if (!marks.includes(' ')) {
            const text = raw.slice(columns);
            if (text.includes('\0'))
                binary = true;
            pending.push([line, text]);
        }
        line++;
    }
    closeFile();
    return { findings: tally.findings, suppressed: tally.suppressed, allowed: tally.allowed, scanned };
}
export function scanStaged(cwd, baseEnv, isAllowed) {
    const diff = gitRead('diff', ['--cached', ...DIFF_FLAGS], cwd, baseEnv);
    if (!diff.ok)
        return { ok: false, error: `cannot read the staged diff: ${diff.error}` };
    return { ok: true, ...scanDiff(diff.stdout, undefined, isAllowed) };
}
function resolveCommit(cwd, revision, baseEnv) {
    if (revision === '' || revision.startsWith('-')) {
        return { ok: false, error: `not a usable revision: ${JSON.stringify(revision)}` };
    }
    const result = gitRead('rev-parse', ['--verify', '--quiet', `${revision}^{commit}`], cwd, baseEnv);
    if (!result.ok || !COMMIT_ID.test(result.stdout)) {
        return { ok: false, error: `git cannot resolve ${revision} to a commit` };
    }
    return { ok: true, id: result.stdout };
}
// A commit of the range cannot be changed without a rewrite of history, so a flagged line is cleared when the head's
// copy of its file holds it with the marker added and no longer holds it without the marker.
function headMarkerCheck(cwd, head, baseEnv) {
    const byFile = new Map();
    return (file, text) => {
        let lines = byFile.get(file);
        if (lines === undefined) {
            const shown = gitRead('show', [`${head}:${file}`], cwd, baseEnv);
            lines = shown.ok ? shown.stdout.split('\n').map((line) => line.trim()) : [];
            byFile.set(file, lines);
        }
        const flagged = text.trim();
        if (lines.includes(flagged))
            return false;
        // The marker must follow the flagged text after a space, so a changed value on a marked line clears nothing.
        return lines.some((line) => line.startsWith(flagged) && /^\s/.test(line.slice(flagged.length)) && line.includes(SUPPRESS_MARKER));
    };
}
function dedupeKey(finding) {
    return [finding.file, finding.line, finding.detector, finding.masked].join('\0');
}
export function scanRange(cwd, base, head, baseEnv, isAllowed) {
    const shallow = gitRead('rev-parse', ['--is-shallow-repository'], cwd, baseEnv);
    if (!shallow.ok)
        return { ok: false, error: `cannot read the repository: ${shallow.error}` };
    if (shallow.stdout !== 'false') {
        return { ok: false, error: 'the repository is a shallow clone, so git cannot supply the full range' };
    }
    const from = resolveCommit(cwd, base, baseEnv);
    if (!from.ok)
        return from;
    const to = resolveCommit(cwd, head, baseEnv);
    if (!to.ok)
        return to;
    const listed = gitRead('log', ['--format=%H', to.id, `^${from.id}`], cwd, baseEnv);
    if (!listed.ok)
        return { ok: false, error: `cannot list the commits in the range: ${listed.error}` };
    const commits = listed.stdout.split('\n').filter((id) => COMMIT_ID.test(id));
    const isCleared = headMarkerCheck(cwd, to.id, baseEnv);
    const seen = new Set();
    const findings = [];
    let suppressed = 0;
    let allowed = 0;
    let scanned = 0;
    for (const commit of commits) {
        const shown = gitRead('show', ['--format=', '--cc', ...DIFF_FLAGS, commit], cwd, baseEnv);
        if (!shown.ok)
            return { ok: false, error: `cannot read commit ${commit}: ${shown.error}` };
        const result = scanDiff(shown.stdout, isCleared, isAllowed);
        suppressed += result.suppressed;
        allowed += result.allowed;
        scanned += result.scanned;
        for (const finding of result.findings) {
            const key = dedupeKey(finding);
            if (seen.has(key))
                continue;
            seen.add(key);
            findings.push(finding);
        }
    }
    return { ok: true, findings, suppressed, allowed, scanned, commits: commits.length };
}
