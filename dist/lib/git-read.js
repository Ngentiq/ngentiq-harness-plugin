// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import { spawnSync } from 'node:child_process';
export const READ_ONLY_SUBCOMMANDS = ['status', 'log', 'diff', 'show', 'ls-files', 'rev-parse'];
const MAX_OUTPUT_BYTES = 16 * 1024 * 1024;
const FILE_WRITING_OPTIONS = ['--output'];
const PROGRAM_RUNNING_OPTIONS = ['--ext-diff', '--textconv', '--filters'];
// Exact option names that are also prefixes of a refused option; git matches them exactly, not as abbreviations.
const EXACT_OPTIONS = new Set(['--text']);
const DIFF_PRODUCING_SUBCOMMANDS = new Set(['diff', 'log', 'show']);
const CONFIG_LOCATION_VARIABLES = ['GIT_CONFIG_GLOBAL', 'GIT_CONFIG_SYSTEM', 'GIT_CONFIG_NOSYSTEM'];
function isReadOnlySubcommand(subcommand) {
    return READ_ONLY_SUBCOMMANDS.includes(subcommand);
}
function matchesOption(arg, options) {
    if (!arg.startsWith('--'))
        return false;
    const name = arg.split('=', 1)[0];
    if (name.length <= 2 || EXACT_OPTIONS.has(name))
        return false;
    return options.some((option) => option.startsWith(name));
}
export function cleanGitEnv(env = process.env) {
    const clean = {};
    for (const [key, value] of Object.entries(env)) {
        if (!key.toUpperCase().startsWith('GIT_'))
            clean[key] = value;
    }
    clean.GIT_OPTIONAL_LOCKS = '0';
    return clean;
}
// A caller that passes a base environment chooses which config files git reads; every other GIT_ variable is dropped.
function readEnv(baseEnv) {
    if (baseEnv === undefined)
        return cleanGitEnv();
    const env = cleanGitEnv(baseEnv);
    for (const key of CONFIG_LOCATION_VARIABLES) {
        const value = baseEnv[key];
        if (value !== undefined)
            env[key] = value;
    }
    return env;
}
export function gitRead(subcommand, args, cwd, baseEnv) {
    if (!isReadOnlySubcommand(subcommand)) {
        return { ok: false, error: `git ${subcommand} is not a read-only subcommand`, exitCode: null };
    }
    const writing = args.find((arg) => matchesOption(arg, FILE_WRITING_OPTIONS));
    if (writing !== undefined) {
        return { ok: false, error: `git option ${writing} writes a file`, exitCode: null };
    }
    const running = args.find((arg) => matchesOption(arg, PROGRAM_RUNNING_OPTIONS));
    if (running !== undefined) {
        return { ok: false, error: `git option ${running} runs a program the repository configures`, exitCode: null };
    }
    const diffGuards = DIFF_PRODUCING_SUBCOMMANDS.has(subcommand) ? ['--no-ext-diff', '--no-textconv'] : [];
    const result = spawnSync('git', ['-c', 'core.fsmonitor=false', subcommand, ...diffGuards, ...args], {
        cwd,
        env: readEnv(baseEnv),
        encoding: 'utf8',
        shell: false,
        stdio: ['ignore', 'pipe', 'pipe'],
        maxBuffer: MAX_OUTPUT_BYTES,
    });
    if (result.error) {
        return { ok: false, error: result.error.message, exitCode: null };
    }
    if (result.status !== 0) {
        const stderr = result.stderr.trim();
        return {
            ok: false,
            error: stderr || `git ${subcommand} exited with ${result.status ?? result.signal}`,
            exitCode: result.status,
        };
    }
    return { ok: true, stdout: result.stdout.trimEnd() };
}
const SETTING_UNSET_EXIT_CODE = 1;
/**
 * Reads every value of one git setting as git itself would resolve it in the given folder. An
 * unset setting gives no values. `kind: 'bool'` makes git print `true` or `false` and fail on a
 * value that is not a boolean. The call only reads: it runs `git config --get-all`.
 */
export function gitSetting(key, cwd, kind = 'text', baseEnv) {
    const type = kind === 'bool' ? ['--type=bool'] : [];
    const result = spawnSync('git', ['config', ...type, '--get-all', key], {
        cwd,
        env: readEnv(baseEnv),
        encoding: 'utf8',
        shell: false,
        stdio: ['ignore', 'pipe', 'pipe'],
        maxBuffer: MAX_OUTPUT_BYTES,
    });
    if (result.error)
        return { ok: false, error: result.error.message };
    if (result.status === SETTING_UNSET_EXIT_CODE)
        return { ok: true, values: [] };
    if (result.status !== 0) {
        const stderr = result.stderr.trim();
        return { ok: false, error: stderr || `git config exited with ${result.status ?? result.signal}` };
    }
    return { ok: true, values: result.stdout.split('\n').filter((line) => line !== '') };
}
