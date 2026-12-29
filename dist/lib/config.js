// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { isWithin } from './path-containment.js';
import { projectRoot } from './paths.js';
export const CONFIG_RELATIVE_PATH = path.join('.ngentiq', 'config.yml');
export const DEFAULT_CONFIG = {
    project: {
        name: '',
        type: '',
        default_branch: 'main',
        test_command: '',
    },
    analysis: { exclude_paths: [] },
    standards: {
        coding: { enabled: true },
        testing: { enabled: true },
        architecture: { enabled: true },
        api: { enabled: false },
        database: { enabled: false },
        style_guide: { enabled: false },
    },
    infrastructure: {
        cicd: { enabled: false },
        environment: { enabled: false },
        deployment: { enabled: false },
        observability: { enabled: false },
    },
    monorepo: { subprojects: [] },
    sdlc_pipeline: {
        cycle_limits: { verification_max: 2, review_max: 2 },
    },
    build_pipeline: { state_dir: '.ngentiq/build-state' },
    // fix_severity is the lowest severity that nq-work fixes, as in Step 7 of skills/nq-work/SKILL.md.
    verification: { check_commands: [], fix_severity: 'error' },
    git: { protected_branches: [], push_check: true },
    shell: { one_command_rule: true },
    worktrees: { path: '' },
    plans: { commit: false },
    // One row per kind of work, as in skills/nq-work/models.md. agents/nq-{kind}.md names the same model and effort,
    // and a test compares them. In a project's file the model `session` is the session's own model.
    model_selection: {
        judgment: { model: 'claude-opus-5-6', effort: 'medium' },
        assurance: { model: 'claude-opus-5-6', effort: 'medium' },
        execution: { model: 'claude-opus-5-6', effort: 'medium' },
        authoring: { model: 'claude-opus-5-6', effort: 'medium' },
        scout: { model: 'claude-opus-5-6', effort: 'medium' },
    },
};
export const EFFORT_LEVELS = ['low', 'medium', 'high', 'xhigh', 'max'];
export const FIX_SEVERITIES = ['error', 'warning'];
const loaded = new Map();
export function isMapping(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
export function isScalar(value) {
    return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';
}
function kindOf(value) {
    if (Array.isArray(value))
        return 'list';
    return isMapping(value) ? 'mapping' : 'scalar';
}
function deepMerge(base, over) {
    const out = { ...base };
    for (const [key, value] of Object.entries(over)) {
        if (value === undefined || value === null)
            continue;
        const current = out[key];
        if (current !== undefined && kindOf(current) !== kindOf(value))
            continue;
        out[key] = isMapping(current) && isMapping(value) ? deepMerge(current, value) : value;
    }
    return out;
}
export function describeKind(value) {
    if (value === null)
        return 'null';
    if (Array.isArray(value))
        return 'a list';
    if (typeof value === 'object')
        return 'a mapping';
    return `a ${typeof value}`;
}
export function firstLine(err) {
    const text = err instanceof Error ? err.message : String(err);
    return text.split('\n').find((line) => line.trim() !== '') ?? text;
}
export function loadYamlFile(filePath, displayName) {
    let text;
    try {
        text = fs.readFileSync(filePath, 'utf8');
    }
    catch (err) {
        if (err.code === 'ENOENT')
            return { raw: {}, error: '' };
        return { raw: {}, error: `${displayName} could not be read: ${firstLine(err)}` };
    }
    let parsed;
    try {
        parsed = parseYaml(text);
    }
    catch (err) {
        return { raw: {}, error: `${displayName} is not valid YAML: ${firstLine(err)}` };
    }
    if (parsed === null || parsed === undefined)
        return { raw: {}, error: '' };
    if (!isMapping(parsed)) {
        return {
            raw: {},
            error: `${displayName} must be a mapping of top-level keys, but it parsed as ${describeKind(parsed)}`,
        };
    }
    return { raw: parsed, error: '' };
}
export function lookup(obj, key) {
    let current = obj;
    for (const part of key.split('.')) {
        if (!isMapping(current))
            return undefined;
        current = current[part];
    }
    return current;
}
function splitCsv(csv) {
    return csv
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
}
export function configFilePath() {
    return path.join(projectRoot(), CONFIG_RELATIVE_PATH);
}
function loadConfig(configPath) {
    const resolved = configPath ? path.resolve(configPath) : configFilePath();
    const cached = loaded.get(resolved);
    if (cached)
        return cached;
    const displayName = configPath ? resolved : CONFIG_RELATIVE_PATH;
    const { raw, error } = loadYamlFile(resolved, displayName);
    const merged = deepMerge(structuredClone(DEFAULT_CONFIG), raw);
    const entry = { raw, error, merged, displayName };
    loaded.set(resolved, entry);
    return entry;
}
export function readConfig(configPath) {
    return loadConfig(configPath).merged;
}
function rawConfig(configPath) {
    return loadConfig(configPath).raw;
}
export function configError(configPath) {
    const { raw, error, displayName } = loadConfig(configPath);
    if (error)
        return error;
    const git = raw['git'];
    if (git !== undefined && git !== null && !isMapping(git)) {
        return `${displayName}: git is ${describeKind(git)}, not a mapping, so git.protected_branches cannot be read`;
    }
    return '';
}
export function configValue(key) {
    return lookup(rawConfig(), key);
}
export function configGet(key, defaultValue = '') {
    const value = configValue(key);
    return isScalar(value) ? String(value) : defaultValue;
}
export function configGetList(key, defaultCsv = '') {
    const value = configValue(key);
    if (Array.isArray(value))
        return value.filter(isScalar).map(String);
    if (typeof value === 'string')
        return splitCsv(value);
    return splitCsv(defaultCsv);
}
/**
 * Reads `git.protected_branches` from the configuration file of the given folder, which may be any
 * folder and not only the project root. The file is read on every call. A missing file or key
 * gives an empty list. A file that cannot be read gives the error.
 */
export function protectedBranchesAt(folder) {
    const file = path.join(folder, CONFIG_RELATIVE_PATH);
    const { raw, error } = loadYamlFile(file, file);
    const value = lookup(raw, 'git.protected_branches');
    const entries = Array.isArray(value) ? value.filter(isScalar).map(String) : typeof value === 'string' ? splitCsv(value) : [];
    return { file, list: entries.map((entry) => entry.trim()).filter(Boolean), error };
}
/**
 * Reads the switch `git.push_check` from the configuration file of the given folder. The file is
 * read on every call. A missing file, a missing key or a value that is not true or false gives
 * undefined.
 */
export function pushCheckAt(folder) {
    const file = path.join(folder, CONFIG_RELATIVE_PATH);
    const value = lookup(loadYamlFile(file, file).raw, 'git.push_check');
    if (value === true || value === 'true')
        return { file, value: true };
    if (value === false || value === 'false')
        return { file, value: false };
    return { file, value: undefined };
}
export function isFeatureEnabled(key) {
    const value = configValue(key);
    if (value === true || value === 'true')
        return true;
    if (value === false || value === 'false')
        return false;
    return lookup(DEFAULT_CONFIG, key) === true;
}
export function configGetScoped(key, defaultValue, subproject) {
    if (subproject) {
        const root = projectRoot();
        const subDir = path.resolve(root, subproject);
        if (isWithin(root, subDir)) {
            const displayName = path.join(subproject, CONFIG_RELATIVE_PATH);
            const { raw } = loadYamlFile(path.join(subDir, CONFIG_RELATIVE_PATH), displayName);
            const value = lookup(raw, key);
            if (isScalar(value))
                return String(value);
        }
    }
    return configGet(key, defaultValue);
}
export function resetConfig() {
    loaded.clear();
}
