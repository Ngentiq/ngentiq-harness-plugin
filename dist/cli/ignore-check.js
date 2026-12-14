// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import { spawnSync } from 'node:child_process';
import { isEntryPoint } from '../lib/entry-point.js';
import { cleanGitEnv } from '../lib/git-read.js';
export const EXIT_DONE = 0;
export const EXIT_USAGE = 2;
const USAGE = 'usage: ignore-check <path>...';
// `git check-ignore` exits 0 for an ignored path and 1 for one that is not.
const GIT_IGNORED = 0;
const GIT_NOT_IGNORED = 1;
function stateOf(arg, cwd) {
    const result = spawnSync('git', ['check-ignore', '-q', '--', arg], {
        cwd,
        env: cleanGitEnv(),
        shell: false,
        stdio: 'ignore',
    });
    if (result.status === GIT_IGNORED)
        return 'IGNORED';
    if (result.status === GIT_NOT_IGNORED)
        return 'NOT-IGNORED';
    return 'UNKNOWN';
}
// "Not ignored" is an answer and no failure, so the program exits 0 for every path it could ask git about.
export function run(argv, context) {
    const option = argv.find((arg) => arg.startsWith('-'));
    if (argv.length === 0 || option !== undefined) {
        const error = option === undefined ? 'no path given' : `unknown option: ${option}`;
        context.stderr(`ignore-check: ${error}\n${USAGE}\n`);
        return EXIT_USAGE;
    }
    const lines = argv.map((arg) => `${stateOf(arg, context.cwd)} ${arg}`);
    context.stdout(`${lines.join('\n')}\n`);
    return EXIT_DONE;
}
if (isEntryPoint(import.meta.url)) {
    process.exitCode = run(process.argv.slice(2), {
        cwd: process.cwd(),
        stdout: (text) => process.stdout.write(text),
        stderr: (text) => process.stderr.write(text),
    });
}
