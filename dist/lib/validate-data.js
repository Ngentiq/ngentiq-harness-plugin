// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml, YAMLParseError } from 'yaml';
import * as z from 'zod';
import { BuildStateSchema, STATE_FILE_EXTENSION, stateDir } from './build-state.js';
import { DEFAULT_CONFIG, EFFORT_LEVELS, FIX_SEVERITIES, firstLine, isMapping, isScalar, lookup } from './config.js';
import { resolveRealPath, toPosix } from './path-containment.js';
const ROOT = '(root)';
function kindOf(value) {
    if (value === null)
        return 'null';
    if (Array.isArray(value))
        return 'array';
    if (isMapping(value))
        return 'mapping';
    return typeof value;
}
function childPath(parent, key) {
    if (typeof key === 'number')
        return `${parent}[${key}]`;
    const name = String(key);
    return parent ? `${parent}.${name}` : name;
}
function isBlank(value) {
    return typeof value !== 'string' || value.trim() === '';
}
function schemaIssues(schema, data) {
    const result = schema.safeParse(data);
    if (result.success)
        return [];
    return result.error.issues.flatMap((issue) => {
        const base = issue.path.reduce((acc, key) => childPath(acc, key), '');
        if (issue.code === 'unrecognized_keys') {
            return issue.keys.map((key) => ({ where: childPath(base, key), reason: 'unknown field' }));
        }
        return [{ where: base || ROOT, reason: issue.message }];
    });
}
const REQUIRED_CONFIG_STRINGS = ['project.name', 'project.type'];
const CONFIG_CHOICES = {
    'project.type': ['monorepo', 'single'],
    'verification.fix_severity': FIX_SEVERITIES,
    ...Object.fromEntries(Object.keys(DEFAULT_CONFIG.model_selection).map((kind) => [`model_selection.${kind}.effort`, EFFORT_LEVELS])),
};
const CSV_LIST_KEYS = new Set(['git.protected_branches']);
// The config loader treats null as unset and reads 'true' and 'false' as booleans
// and a comma-separated string as a list.
function typeIssues(value, expected, at) {
    if (value === null)
        return [];
    if (typeof expected === 'boolean' && (value === 'true' || value === 'false'))
        return [];
    if (CSV_LIST_KEYS.has(at) && typeof value === 'string')
        return [];
    if (isMapping(expected)) {
        if (!isMapping(value))
            return [{ where: at || ROOT, reason: `expected mapping, got ${kindOf(value)}` }];
        return Object.entries(value).flatMap(([key, child]) => key in expected ? typeIssues(child, expected[key], childPath(at, key)) : []);
    }
    const want = kindOf(expected);
    const got = kindOf(value);
    return want === got ? [] : [{ where: at, reason: `expected ${want}, got ${got}` }];
}
function listEntryIssues(list, at, check) {
    return Array.isArray(list) ? list.flatMap((entry, i) => check(entry, childPath(at, i))) : [];
}
function checkCommandIssues(list) {
    const seen = new Set();
    return listEntryIssues(list, 'verification.check_commands', (entry, where) => {
        if (!isMapping(entry))
            return [{ where, reason: `expected mapping, got ${kindOf(entry)}` }];
        const issues = ['name', 'command']
            .filter((field) => isBlank(entry[field]))
            .map((field) => ({ where: childPath(where, field), reason: 'required non-empty string' }));
        if (typeof entry.name === 'string' && entry.name.trim() !== '') {
            const name = entry.name.trim();
            if (seen.has(name))
                issues.push({ where: childPath(where, 'name'), reason: `duplicate name "${name}"` });
            seen.add(name);
        }
        const paths = entry.paths;
        if (paths !== undefined && paths !== null) {
            if (!Array.isArray(paths)) {
                issues.push({ where: childPath(where, 'paths'), reason: `expected array, got ${kindOf(paths)}` });
            }
            else {
                issues.push(...listEntryIssues(paths, childPath(where, 'paths'), (item, at) => isBlank(item) ? [{ where: at, reason: 'required non-empty string' }] : []));
            }
        }
        return issues;
    });
}
function validateConfig(data) {
    if (!isMapping(data))
        return [{ where: ROOT, reason: `expected mapping, got ${kindOf(data)}` }];
    const issues = typeIssues(data, DEFAULT_CONFIG, '');
    for (const key of REQUIRED_CONFIG_STRINGS) {
        if (isBlank(lookup(data, key)))
            issues.push({ where: key, reason: 'required non-empty string' });
    }
    for (const [key, allowed] of Object.entries(CONFIG_CHOICES)) {
        const value = lookup(data, key);
        if (typeof value === 'string' && !allowed.includes(value)) {
            issues.push({ where: key, reason: `"${value}" is not one of: ${allowed.join(', ')}` });
        }
    }
    issues.push(...listEntryIssues(lookup(data, 'git.protected_branches'), 'git.protected_branches', (entry, where) => !isScalar(entry) || String(entry).trim() === ''
        ? [{ where, reason: 'required non-empty string' }]
        : []), ...checkCommandIssues(lookup(data, 'verification.check_commands')));
    return issues;
}
const StringList = z.array(z.string());
const Timestamp = z.iso.datetime({ offset: true });
const TechnologyProfileSchema = z.object({
    languages: StringList,
    frameworks: z.record(z.string(), StringList),
    build_tools: StringList,
    test_frameworks: StringList,
    databases: StringList,
    infrastructure: z.object({
        ci: z.string().nullable(),
        container: z.string().nullable(),
        cloud: z.string().nullable(),
    }),
    source: z.record(z.string(), z.string()).optional(),
    detected_at: Timestamp,
    detection_method: z.string().min(1),
});
const DependencyGraphSchema = z.object({
    generated_at: Timestamp,
    generated_by: z.string().min(1),
    project_type: z.string(),
    modules: z.array(z.object({
        name: z.string().min(1),
        path: z.string(),
        layer: z.string(),
        depends_on: StringList,
        depended_on_by: StringList,
        external_dependencies: StringList,
    })),
    layers: z.array(z.object({
        name: z.string().min(1),
        modules: StringList,
        allowed_dependencies: StringList,
        violations: z.array(z.object({
            source_module: z.string(),
            target_module: z.string(),
            file: z.string(),
            description: z.string(),
        })),
    })),
    circular_dependencies: z.array(z.object({ cycle: StringList, files: StringList })),
    external_services: z.array(z.object({
        name: z.string().min(1),
        type: z.enum(['REST', 'gRPC', 'database', 'message-queue', 'cache', 'other']),
        called_from: StringList,
    })),
});
function validateBuildState(data, absPath) {
    const issues = schemaIssues(BuildStateSchema, data);
    if (issues.length > 0 || !isMapping(data))
        return issues;
    const id = data.build_id;
    if (path.basename(absPath, STATE_FILE_EXTENSION) !== id) {
        issues.push({ where: 'build_id', reason: `"${String(id)}" does not match the file name` });
    }
    return issues;
}
function endsWithPath(absPath, relPosix) {
    const posix = toPosix(absPath);
    return posix === relPosix || posix.endsWith('/' + relPosix);
}
function inStateDir(absPath) {
    if (path.extname(absPath) !== STATE_FILE_EXTENSION)
        return false;
    let dir;
    try {
        dir = stateDir();
    }
    catch {
        // A state folder outside the project is refused, so no path is inside it.
        return false;
    }
    return resolveRealPath(path.dirname(absPath)) === resolveRealPath(dir);
}
export const DATA_SCHEMAS = [
    {
        id: 'config',
        path: '.ngentiq/config.yml',
        matches: (absPath) => endsWithPath(absPath, '.ngentiq/config.yml'),
        validate: (data) => validateConfig(data),
    },
    {
        id: 'technology-profile',
        path: '.ngentiq/data/technology-profile.json',
        matches: (absPath) => endsWithPath(absPath, '.ngentiq/data/technology-profile.json'),
        validate: (data) => schemaIssues(TechnologyProfileSchema, data),
    },
    {
        id: 'dependency-graph',
        path: '.ngentiq/data/dependency-graph.json',
        matches: (absPath) => endsWithPath(absPath, '.ngentiq/data/dependency-graph.json'),
        validate: (data) => schemaIssues(DependencyGraphSchema, data),
    },
    {
        id: 'build-state',
        path: '<state folder>/*.json',
        matches: inStateDir,
        validate: validateBuildState,
    },
];
export function schemaFor(file) {
    const abs = path.resolve(file);
    return DATA_SCHEMAS.find((schema) => schema.matches(abs)) ?? null;
}
function jsonErrorLine(text, message) {
    const line = /\(line (\d+) column \d+\)/.exec(message);
    if (line)
        return `line ${line[1]}`;
    const position = /at position (\d+)/.exec(message);
    if (position)
        return `line ${text.slice(0, Number(position[1])).split('\n').length}`;
    return 'line ?';
}
function parseJson(text) {
    try {
        return { ok: true, data: JSON.parse(text) };
    }
    catch (err) {
        const message = firstLine(err);
        return { ok: false, issue: { where: jsonErrorLine(text, message), reason: `JSON syntax: ${message}` } };
    }
}
function parseYamlText(text) {
    try {
        return { ok: true, data: parseYaml(text) };
    }
    catch (err) {
        const line = err instanceof YAMLParseError ? err.linePos?.[0]?.line : undefined;
        return {
            ok: false,
            issue: { where: line ? `line ${line}` : 'line ?', reason: `YAML syntax: ${firstLine(err)}` },
        };
    }
}
const PARSERS = {
    '.json': parseJson,
    '.yml': parseYamlText,
    '.yaml': parseYamlText,
};
export function validateFile(file) {
    const parser = PARSERS[path.extname(file).toLowerCase()];
    if (!parser) {
        return { status: 'error', reason: `unsupported extension (expected ${Object.keys(PARSERS).join(', ')})` };
    }
    let text;
    try {
        text = fs.readFileSync(file, 'utf8');
    }
    catch (err) {
        return { status: 'error', reason: firstLine(err) };
    }
    const schema = schemaFor(file);
    if (!schema)
        return { status: 'unknown' };
    const parsed = parser(text);
    if (!parsed.ok)
        return { status: 'invalid', schema: schema.id, issues: [parsed.issue] };
    const issues = schema.validate(parsed.data, path.resolve(file));
    return issues.length === 0
        ? { status: 'ok', schema: schema.id }
        : { status: 'invalid', schema: schema.id, issues };
}
