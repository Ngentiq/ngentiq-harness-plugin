// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import { isEntryPoint } from '../lib/entry-point.js';
import { PUSH_FORM, holdsPush, localBlock, pushVerdict, } from '../lib/git-guard.js';
import { projectRoot } from '../lib/paths.js';
import { deny, runHook } from '../lib/run-hook.js';
import { readStdinJson } from '../lib/stdin.js';
/** The blocked form and the reason on the first line, and what to run or do instead on the second. */
export function blockMessage(block) {
    return `[ngentiq] Blocked \`${block.form}\`: ${block.reason}.\n${block.next}\n`;
}
/** The reason on the first line, what to run instead on the second, and the repository judged on the third. */
export function pushBlockMessage(block) {
    const judged = block.repository === undefined ? '' : `The guard judged the repository at ${block.repository}.\n`;
    return `[ngentiq] Blocked \`${PUSH_FORM}\`: ${block.reason}.\n${block.next}\n${judged}`;
}
export function pushNoticeMessage(notice) {
    return `[ngentiq] ${notice}`;
}
/**
 * Returns the deny message for a Bash call the guard blocks, or null to pass it. A form that
 * destroys work on this machine is blocked wherever it stands in the line. A `git checkout` of
 * one name is judged by asking git in the folder the command runs in. A push is judged against
 * the protected branches of the repository it targets. `data.cwd` is the folder the command
 * runs in.
 */
export function guardGit(data, options = {}) {
    if (data.tool_name !== 'Bash')
        return null;
    const input = data.tool_input;
    if (!input || typeof input !== 'object')
        return null;
    const command = input.command;
    if (typeof command !== 'string' || command.trim() === '')
        return null;
    const cwd = typeof data.cwd === 'string' && data.cwd !== '' ? data.cwd : process.cwd();
    const env = options.env ?? process.env;
    const block = localBlock(command, cwd, env);
    if (block !== null)
        return blockMessage(block);
    if (!holdsPush(command))
        return null;
    const verdict = pushVerdict(command, cwd, options.installRoot ?? projectRoot(), env);
    if (!verdict.pass)
        return pushBlockMessage(verdict.block);
    if (verdict.notice !== undefined)
        options.onNotice?.(pushNoticeMessage(verdict.notice));
    return null;
}
if (isEntryPoint(import.meta.url)) {
    await runHook('git-guard', 'PreToolUse', () => {
        const message = guardGit(readStdinJson(), {
            onNotice: (notice) => process.stdout.write(`${JSON.stringify({ systemMessage: notice })}\n`),
        });
        if (message !== null)
            deny(message);
    }, { onError: 'deny' });
}
