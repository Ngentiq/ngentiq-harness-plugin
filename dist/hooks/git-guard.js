// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import path from 'node:path';
import { isEntryPoint } from '../lib/entry-point.js';
import { PUSH_FORM, holdsPush, localBlock, pushVerdict, } from '../lib/git-guard.js';
import { projectRoot } from '../lib/paths.js';
import { deny, failureMessage, runHook } from '../lib/run-hook.js';
import { readStdinJson, readStdinRaw } from '../lib/stdin.js';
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
/** Returns true when the stdin hook payload uses Antigravity's camelCase PreToolUse schema. */
export function isAntigravityPayload(data) {
    return ((typeof data.toolCall === 'object' && data.toolCall !== null) ||
        typeof data.hookEventName === 'string' ||
        Array.isArray(data.workspacePaths));
}
function extractCommand(data) {
    if (data.tool_name === 'Bash' || data.tool_name === 'Shell') {
        const input = data.tool_input;
        if (!input || typeof input !== 'object')
            return null;
        const command = input.command;
        return typeof command === 'string' && command.trim() !== '' ? command : null;
    }
    if (typeof data.toolCall === 'object' && data.toolCall !== null) {
        const toolCall = data.toolCall;
        if (toolCall.name !== 'run_command')
            return null;
        const args = toolCall.args;
        if (!args || typeof args !== 'object')
            return null;
        const command = args.CommandLine;
        return typeof command === 'string' && command.trim() !== '' ? command : null;
    }
    // Cursor / Grok Build beforeShellExecution passes the shell command at the top level.
    if (data.tool_name === undefined && data.toolCall === undefined && typeof data.command === 'string') {
        return data.command.trim() !== '' ? data.command : null;
    }
    return null;
}
function containsPath(parent, child) {
    const rel = path.relative(path.resolve(parent), path.resolve(child));
    return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}
function pickWorkspaceRoot(roots, cwd) {
    if (!Array.isArray(roots))
        return null;
    const matching = roots
        .filter((entry) => typeof entry === 'string' && entry !== '' && containsPath(entry, cwd))
        .sort((a, b) => path.resolve(b).length - path.resolve(a).length);
    return matching[0] ?? null;
}
function resolveInstallRoot(data, cwd, options) {
    if (options.installRoot !== undefined)
        return options.installRoot;
    if (isAntigravityPayload(data)) {
        const matched = pickWorkspaceRoot(data.workspacePaths, cwd);
        if (matched !== null)
            return matched;
        if (typeof data.cwd === 'string' && data.cwd !== '')
            return data.cwd;
    }
    if (Array.isArray(data.workspace_roots)) {
        const matched = pickWorkspaceRoot(data.workspace_roots, cwd);
        if (matched !== null)
            return matched;
        if (typeof data.cwd === 'string' && data.cwd !== '')
            return data.cwd;
    }
    return projectRoot();
}
/**
 * Returns the deny message for a Bash (Claude Code) or run_command (Antigravity) call the guard
 * blocks, or null to pass it. A form that destroys work on this machine is blocked wherever it
 * stands in the line. A `git checkout` of one name is judged by asking git in the folder the
 * command runs in. A push is judged against the protected branches of the repository it targets.
 * `data.cwd` is the folder the command runs in.
 */
export function guardGit(data, options = {}) {
    const command = extractCommand(data);
    if (command === null)
        return null;
    const cwd = typeof data.cwd === 'string' && data.cwd !== '' ? data.cwd : process.cwd();
    const env = options.env ?? process.env;
    const block = localBlock(command, cwd, env);
    if (block !== null)
        return blockMessage(block);
    if (!holdsPush(command))
        return null;
    const verdict = pushVerdict(command, cwd, resolveInstallRoot(data, cwd, options), env);
    if (!verdict.pass)
        return pushBlockMessage(verdict.block);
    if (verdict.notice !== undefined)
        options.onNotice?.(pushNoticeMessage(verdict.notice));
    return null;
}
/** Runs git-guard for an Antigravity PreToolUse hook, always emitting JSON on stdout with exit 0. */
export function runAntigravityEntryPoint() {
    try {
        const raw = readStdinRaw();
        if (raw === '') {
            throw new Error('empty hook input on stdin');
        }
        const parsed = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            throw new Error('hook input on stdin must be a JSON object');
        }
        const payload = parsed;
        let notice;
        const message = guardGit(payload, {
            onNotice: (text) => {
                notice = text;
            },
        });
        if (message !== null) {
            process.stdout.write(`${JSON.stringify({ decision: 'deny', reason: message.trimEnd() })}\n`);
            return;
        }
        if (notice !== undefined) {
            process.stdout.write(`${JSON.stringify({ decision: 'allow', reason: notice })}\n`);
            return;
        }
        process.stdout.write('{}\n');
    }
    catch (err) {
        process.stdout.write(`${JSON.stringify({ decision: 'deny', reason: failureMessage('git-guard', err, 'deny') })}\n`);
    }
}
/** Runs git-guard for a Cursor (Grok Build) beforeShellExecution hook, always emitting JSON on stdout with exit 0. */
export function runCursorEntryPoint() {
    try {
        const raw = readStdinRaw();
        if (raw === '') {
            throw new Error('empty hook input on stdin');
        }
        const parsed = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            throw new Error('hook input on stdin must be a JSON object');
        }
        const payload = parsed;
        let notice;
        const message = guardGit(payload, {
            onNotice: (text) => {
                notice = text;
            },
        });
        if (message !== null) {
            const reason = message.trimEnd();
            process.stdout.write(`${JSON.stringify({ permission: 'deny', user_message: reason, agent_message: reason })}\n`);
            return;
        }
        if (notice !== undefined) {
            process.stdout.write(`${JSON.stringify({ permission: 'allow', agent_message: notice })}\n`);
            return;
        }
        process.stdout.write(`${JSON.stringify({ permission: 'allow' })}\n`);
    }
    catch (err) {
        const reason = failureMessage('git-guard', err, 'deny');
        process.stdout.write(`${JSON.stringify({ permission: 'deny', user_message: reason, agent_message: reason })}\n`);
    }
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
