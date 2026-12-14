// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { CONFIG_RELATIVE_PATH, describeKind, firstLine, isMapping } from './config.js';
export function toRepoPath(file) {
    return path.posix.normalize(file.trim().replaceAll('\\', '/')).replace(/^\.\//, '');
}
export const CONFIG_REPO_PATH = toRepoPath(CONFIG_RELATIVE_PATH);
function failure(reason) {
    return { ok: false, error: `${CONFIG_REPO_PATH}: ${reason}` };
}
/** Reads `secret_scan.allow` from the text of a configuration file. A missing file is `null` and lists nothing. */
export function parseAllowList(text) {
    if (text === null)
        return { ok: true, entries: [] };
    let parsed;
    try {
        parsed = parseYaml(text);
    }
    catch (error) {
        return failure(`not valid YAML: ${firstLine(error)}`);
    }
    if (parsed === null || parsed === undefined)
        return { ok: true, entries: [] };
    if (!isMapping(parsed))
        return failure(`must be a mapping of top-level keys, but it parsed as ${describeKind(parsed)}`);
    const section = parsed.secret_scan;
    if (section === undefined || section === null)
        return { ok: true, entries: [] };
    if (!isMapping(section))
        return failure(`secret_scan must be a mapping, but it is ${describeKind(section)}`);
    const unknown = Object.keys(section).find((key) => key !== 'allow');
    if (unknown !== undefined)
        return failure(`secret_scan holds the unknown key ${unknown}`);
    const list = section.allow;
    if (list === undefined || list === null)
        return { ok: true, entries: [] };
    if (!Array.isArray(list))
        return failure(`secret_scan.allow must be a list, but it is ${describeKind(list)}`);
    const entries = [];
    for (const [index, entry] of list.entries()) {
        const file = isMapping(entry) && typeof entry.file === 'string' ? entry.file.trim() : '';
        const line = isMapping(entry) && typeof entry.line === 'string' ? entry.line.trim() : '';
        if (file === '' || line === '') {
            return failure(`secret_scan.allow[${index}] needs a file and a line, each a non-empty string`);
        }
        entries.push({ file: toRepoPath(file), line });
    }
    return { ok: true, entries };
}
// The line of an entry, such as `line: '...'`, holds the flagged text too. It is read as YAML so that only the line
// that quotes an entry exactly is cleared.
function quotedLine(text) {
    try {
        const parsed = parseYaml(text.trim().replace(/^-\s+/, ''));
        return isMapping(parsed) && typeof parsed.line === 'string' ? parsed.line.trim() : null;
    }
    catch {
        return null;
    }
}
export function isAllowedLine(entries, repoPath, text) {
    const flagged = text.trim();
    if (entries.some((entry) => entry.file === repoPath && entry.line === flagged))
        return true;
    if (repoPath !== CONFIG_REPO_PATH)
        return false;
    const quoted = quotedLine(text);
    return quoted !== null && entries.some((entry) => entry.line === quoted);
}
