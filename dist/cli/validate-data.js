// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import path from 'node:path';
import { isEntryPoint } from '../lib/entry-point.js';
import { containsRealPath } from '../lib/path-containment.js';
import { projectRoot } from '../lib/paths.js';
import { DATA_SCHEMAS, validateFile } from '../lib/validate-data.js';
export const EXIT_VALID = 0;
export const EXIT_INVALID = 1;
export const EXIT_USAGE = 2;
const USAGE = 'usage: validate-data <file>...';
const UNKNOWN_REASON = `no schema matches this path (known: ${DATA_SCHEMAS.map((schema) => schema.path).join(', ')})`;
function resultLines(arg, result) {
    switch (result.status) {
        case 'ok':
            return [`OK ${arg}`];
        case 'invalid':
            return result.issues.map((issue) => `INVALID ${arg}: ${issue.where}: ${issue.reason}`);
        case 'unknown':
            return [`INVALID ${arg}: ${UNKNOWN_REASON}`];
        case 'error':
            return [`INVALID ${arg}: ${result.reason}`];
    }
}
export function run(argv, context) {
    const option = argv.find((arg) => arg.startsWith('-'));
    if (argv.length === 0 || option !== undefined) {
        const error = option === undefined ? 'no file given' : `unknown option: ${option}`;
        context.stderr(`validate-data: ${error}\n${USAGE}\n`);
        return EXIT_USAGE;
    }
    let outside;
    try {
        const root = projectRoot();
        outside = argv.find((arg) => !containsRealPath(root, path.resolve(context.cwd, arg)));
    }
    catch (error) {
        context.stderr(`validate-data: ${error instanceof Error ? error.message : String(error)}\n`);
        return EXIT_USAGE;
    }
    if (outside !== undefined) {
        context.stderr(`validate-data: path is outside the project: ${outside}\n`);
        return EXIT_USAGE;
    }
    let code = EXIT_VALID;
    const lines = [];
    for (const arg of argv) {
        const result = validateFile(path.resolve(context.cwd, arg));
        if (result.status !== 'ok')
            code = EXIT_INVALID;
        lines.push(...resultLines(arg, result));
    }
    context.stdout(`${lines.join('\n')}\n`);
    return code;
}
if (isEntryPoint(import.meta.url)) {
    process.exitCode = run(process.argv.slice(2), {
        cwd: process.cwd(),
        stdout: (text) => process.stdout.write(text),
        stderr: (text) => process.stderr.write(text),
    });
}
