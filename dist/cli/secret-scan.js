// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import fs from 'node:fs';
import path from 'node:path';
import { isEntryPoint } from '../lib/entry-point.js';
import { gitRead } from '../lib/git-read.js';
import { containsRealPath } from '../lib/path-containment.js';
import { projectRoot } from '../lib/paths.js';
import { CONFIG_REPO_PATH, isAllowedLine, parseAllowList, toRepoPath } from '../lib/secret-scan-allow.js';
import { scanPaths, scanRange, scanStaged, } from '../lib/secret-scan.js';
export const EXIT_CLEAN = 0;
export const EXIT_FINDINGS = 1;
export const EXIT_ERROR = 2;
const USAGE = [
    'usage: secret-scan [--staged] [--json]',
    '       secret-scan [--paths] <file|dir>... [--json]',
    '       secret-scan --range <base-id>..<head-id> [--json]',
].join('\n');
const FULL_COMMIT_ID = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
function parseArgs(argv) {
    let json = false;
    let staged = false;
    let pathsFlag = false;
    let range;
    const paths = [];
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--json')
            json = true;
        else if (arg === '--staged')
            staged = true;
        else if (arg === '--paths')
            pathsFlag = true;
        else if (arg === '--range') {
            if (range !== undefined)
                return { error: '--range takes one pair of commits' };
            const value = argv[i + 1];
            if (value === undefined)
                return { error: '--range needs <base-id>..<head-id>' };
            range = value;
            i++;
        }
        else if (arg.startsWith('-'))
            return { error: `unknown option: ${arg}` };
        else
            paths.push(arg);
    }
    if (range !== undefined) {
        if (staged || pathsFlag || paths.length > 0) {
            return { error: '--range cannot be combined with --staged, --paths or a path' };
        }
        const ends = range.split('..');
        if (ends.length !== 2 || !ends.every((id) => FULL_COMMIT_ID.test(id))) {
            return { error: `--range needs two full commit ids as <base-id>..<head-id>, got ${JSON.stringify(range)}` };
        }
        return { mode: 'range', base: ends[0], head: ends[1], json };
    }
    if (staged && (pathsFlag || paths.length > 0))
        return { error: '--staged takes no paths' };
    if (pathsFlag && paths.length === 0)
        return { error: '--paths needs at least one file or folder' };
    if (paths.length > 0)
        return { mode: 'paths', paths, json };
    return { mode: 'staged', json };
}
// Each mode reads the allow list from the copy it scans: the head commit, the index or the working tree.
// A copy that git cannot show has no allow list, so it clears nothing.
function configText(request, context, top) {
    if (request.mode === 'paths') {
        try {
            return { ok: true, text: fs.readFileSync(path.join(top, CONFIG_REPO_PATH), 'utf8') };
        }
        catch (error) {
            if (error.code === 'ENOENT')
                return { ok: true, text: null };
            return { ok: false, error: `${CONFIG_REPO_PATH} could not be read: ${error.message}` };
        }
    }
    const revision = request.mode === 'range' ? request.head : '';
    const shown = gitRead('show', [`${revision}:${CONFIG_REPO_PATH}`], context.cwd, context.env);
    return { ok: true, text: shown.ok ? shown.stdout : null };
}
// A folder outside a git repository has no repository root, so it has no allow list.
function allowCheck(request, context) {
    const top = gitRead('rev-parse', ['--show-toplevel'], context.cwd, context.env);
    if (!top.ok)
        return { ok: true, check: () => false };
    const config = configText(request, context, top.stdout);
    if (!config.ok)
        return config;
    const list = parseAllowList(config.text);
    if (!list.ok)
        return list;
    const repoPath = request.mode === 'paths'
        ? (file) => toRepoPath(path.relative(top.stdout, fs.realpathSync(path.resolve(context.cwd, file))))
        : (file) => file;
    return { ok: true, check: (file, text) => isAllowedLine(list.entries, repoPath(file), text) };
}
function scan(request, context) {
    const allow = allowCheck(request, context);
    if (!allow.ok)
        return allow;
    switch (request.mode) {
        case 'staged':
            return scanStaged(context.cwd, context.env, allow.check);
        case 'paths': {
            const root = projectRoot();
            const outside = request.paths.find((arg) => !containsRealPath(root, path.resolve(context.cwd, arg)));
            if (outside !== undefined)
                return { ok: false, error: `path is outside the project: ${outside}` };
            return scanPaths(request.paths, allow.check);
        }
        case 'range':
            return scanRange(context.cwd, request.base, request.head, context.env, allow.check);
    }
}
function modeLabel(request) {
    return request.mode === 'range' ? `range ${request.base}..${request.head}` : request.mode;
}
function formatFinding(finding) {
    return `${finding.file}:${finding.line}  [${finding.detector}]  ${finding.masked}`;
}
function textReport(request, result) {
    const counts = [
        `${result.findings.length} finding(s)`,
        `${result.suppressed} suppressed`,
        `${result.allowed} allowed`,
        `${result.scanned} file(s) scanned`,
    ];
    if (result.commits !== undefined)
        counts.push(`${result.commits} commit(s)`);
    const lines = result.findings.map(formatFinding);
    lines.push(`Secret scan (${modeLabel(request)}): ${counts.join(', ')}.`);
    return `${lines.join('\n')}\n`;
}
function jsonReport(request, result) {
    const report = {
        mode: request.mode,
        ...(request.mode === 'range' ? { range: { base: request.base, head: request.head } } : {}),
        findings: result.findings.map(({ file, line, detector, masked }) => ({ file, line, pattern: detector, masked })),
        counts: {
            findings: result.findings.length,
            suppressed: result.suppressed,
            allowed: result.allowed,
            scanned: result.scanned,
            ...(result.commits !== undefined ? { commits: result.commits } : {}),
        },
    };
    return `${JSON.stringify(report, null, 2)}\n`;
}
export function run(argv, context) {
    const request = parseArgs(argv);
    if ('error' in request) {
        context.stderr(`secret-scan: ${request.error}\n${USAGE}\n`);
        return EXIT_ERROR;
    }
    let outcome;
    try {
        outcome = scan(request, context);
    }
    catch (error) {
        context.stderr(`secret-scan: ${error instanceof Error ? error.message : String(error)}\n`);
        return EXIT_ERROR;
    }
    if (!outcome.ok) {
        context.stderr(`secret-scan: ${outcome.error}\n`);
        return EXIT_ERROR;
    }
    context.stdout(request.json ? jsonReport(request, outcome) : textReport(request, outcome));
    return outcome.findings.length === 0 ? EXIT_CLEAN : EXIT_FINDINGS;
}
if (isEntryPoint(import.meta.url)) {
    process.exitCode = run(process.argv.slice(2), {
        cwd: process.cwd(),
        stdout: (text) => process.stdout.write(text),
        stderr: (text) => process.stderr.write(text),
    });
}
