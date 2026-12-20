// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CONFIG_RELATIVE_PATH, isMapping, loadYamlFile, lookup } from '../lib/config.js';
import { isEntryPoint } from '../lib/entry-point.js';
import { gitRead } from '../lib/git-read.js';
export const EXIT_DONE = 0;
export const EXIT_FAILED = 1;
export const EXIT_USAGE = 2;
export const TAIL_LINES = 40;
export const LOG_FOLDER = path.join('tmp', 'nq-commands');
const USAGE = 'usage: run-command (--test | <name>) [--repo <folder>] [--since <commit>]';
const TEST_NAME = 'test';
function parse(argv) {
    const parsed = { test: false, name: '', repo: '', since: '' };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--test') {
            parsed.test = true;
        }
        else if (arg === '--repo' || arg === '--since') {
            const value = argv[++i];
            if (value === undefined || value.startsWith('-'))
                return `${arg} has no value`;
            if (arg === '--repo')
                parsed.repo = value;
            else
                parsed.since = value;
        }
        else if (arg.startsWith('-')) {
            return `unknown option: ${arg}`;
        }
        else if (parsed.name !== '') {
            return `more than one name: ${parsed.name} and ${arg}`;
        }
        else {
            parsed.name = arg;
        }
    }
    if (parsed.test === (parsed.name !== ''))
        return 'give --test or one name';
    return parsed;
}
function text(value) {
    return typeof value === 'string' ? value.trim() : '';
}
// A run reads the target repository's file first and takes each key that it lacks from the install root's file.
function findCommand(args, repo, installRoot) {
    const files = [...new Set([repo, installRoot])].map((folder) => path.join(folder, CONFIG_RELATIVE_PATH));
    for (const file of files) {
        const { raw, error } = loadYamlFile(file, file);
        if (error)
            return error;
        if (args.test) {
            const command = text(lookup(raw, 'project.test_command'));
            if (command !== '')
                return { name: TEST_NAME, command, paths: [] };
            continue;
        }
        const list = lookup(raw, 'verification.check_commands');
        if (!Array.isArray(list))
            continue;
        const entry = list.find((item) => isMapping(item) && text(item.name) === args.name);
        if (!isMapping(entry))
            return `no check command named ${args.name} in ${file}`;
        const command = text(entry.command);
        if (command === '')
            return `the check command ${args.name} in ${file} has no command`;
        const paths = Array.isArray(entry.paths) ? entry.paths.map(text).filter((item) => item !== '') : [];
        return { name: args.name, command, paths };
    }
    return args.test ? 'no project.test_command is configured' : 'no verification.check_commands is configured';
}
function isUnder(file, folder) {
    const clean = folder.replace(/^\.\//, '').replace(/\/+$/, '');
    return clean === '' || clean === '.' || file === clean || file.startsWith(`${clean}/`);
}
/**
 * Says whether a command with the given `paths` must run for the changed files. A path names a
 * file or a folder, and a folder covers every file under it. A path that starts with `!` takes
 * its files out. A list with only `!` paths covers every other file.
 */
export function needsRun(paths, changed) {
    const excluded = paths.filter((item) => item.startsWith('!')).map((item) => item.slice(1));
    const included = paths.filter((item) => !item.startsWith('!'));
    return changed.some((file) => !excluded.some((folder) => isUnder(file, folder)) &&
        (included.length === 0 || included.some((folder) => isUnder(file, folder))));
}
function lastLines(file) {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    if (lines[lines.length - 1] === '')
        lines.pop();
    return lines.slice(-TAIL_LINES);
}
// The program's own exit code is the command's, so the caller reads one exit code for one command.
export function run(argv, context) {
    const fail = (error) => {
        context.stderr(`run-command: ${error}\n${USAGE}\n`);
        return EXIT_USAGE;
    };
    const args = parse(argv);
    if (typeof args === 'string')
        return fail(args);
    const installRoot = path.resolve(context.cwd);
    const repo = args.repo === '' ? installRoot : path.resolve(installRoot, args.repo);
    if (!fs.existsSync(repo))
        return fail(`the folder ${repo} does not exist`);
    const command = findCommand(args, repo, installRoot);
    if (typeof command === 'string')
        return fail(command);
    const head = [`Command: ${command.name}: ${command.command}`];
    if (args.since !== '' && command.paths.length > 0) {
        const diff = gitRead('diff', ['--name-only', `${args.since}..HEAD`], repo);
        if (!diff.ok)
            return fail(`git could not list the files changed since ${args.since}: ${diff.error}`);
        const changed = diff.stdout.split('\n').filter((line) => line !== '');
        if (!needsRun(command.paths, changed)) {
            context.stdout(`${[...head, `Result: skipped, no file changed since ${args.since} lies under its paths`].join('\n')}\n`);
            return EXIT_DONE;
        }
    }
    const logFile = path.join(installRoot, LOG_FOLDER, `${command.name.replace(/[^A-Za-z0-9._-]+/g, '-')}.log`);
    fs.mkdirSync(path.dirname(logFile), { recursive: true });
    const log = fs.openSync(logFile, 'w');
    let result;
    try {
        result = spawnSync(command.command, { cwd: repo, shell: true, stdio: ['ignore', log, log] });
    }
    finally {
        fs.closeSync(log);
    }
    if (result.status === 0) {
        context.stdout(`${[...head, 'Result: passed', 'Exit code: 0', `Log: ${logFile}`].join('\n')}\n`);
        return EXIT_DONE;
    }
    const code = result.status === null ? `none, ${result.signal ?? result.error?.message ?? 'not started'}` : String(result.status);
    const tail = lastLines(logFile);
    context.stdout(`${[...head, 'Result: failed', `Exit code: ${code}`, `Log: ${logFile}`, `Last ${tail.length} lines:`, ...tail].join('\n')}\n`);
    return result.status ?? EXIT_FAILED;
}
if (isEntryPoint(import.meta.url)) {
    process.exitCode = run(process.argv.slice(2), {
        cwd: process.cwd(),
        stdout: (text) => process.stdout.write(text),
        stderr: (text) => process.stderr.write(text),
    });
}
