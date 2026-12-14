// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import fs from 'node:fs';
const STDIN_FD = 0;
let cachedRaw;
let cachedJson;
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
export function readStdinRaw() {
    if (cachedRaw === undefined) {
        try {
            cachedRaw = fs.readFileSync(STDIN_FD, 'utf8').trim();
        }
        catch {
            cachedRaw = '';
        }
    }
    return cachedRaw;
}
export function readStdinJson() {
    if (cachedJson === undefined) {
        const raw = readStdinRaw();
        let parsed = {};
        if (raw) {
            try {
                parsed = JSON.parse(raw);
            }
            catch {
                parsed = {};
            }
        }
        cachedJson = isRecord(parsed) ? parsed : {};
    }
    return cachedJson;
}
export function stdinField(field) {
    let current = readStdinJson();
    for (const part of field.split('.')) {
        if (!isRecord(current))
            return '';
        current = current[part];
    }
    return typeof current === 'string' ? current : '';
}
export function resetStdin() {
    cachedRaw = undefined;
    cachedJson = undefined;
}
