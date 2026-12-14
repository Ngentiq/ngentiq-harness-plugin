// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const MAX_LEVELS_UP = 5;
export const MARKER_FILE = path.join('.claude-plugin', 'plugin.json');
let cachedPackageRoot;
let cachedProjectRoot;
export function findPackageRoot(startDir) {
    const start = path.resolve(startDir);
    let dir = start;
    for (let level = 0; level <= MAX_LEVELS_UP; level++) {
        if (fs.existsSync(path.join(dir, MARKER_FILE)))
            return dir;
        const parent = path.dirname(dir);
        if (parent === dir)
            break;
        dir = parent;
    }
    throw new Error(`ngentiq harness package root not found: no ${MARKER_FILE} in ${start} or the ${MAX_LEVELS_UP} folders above it, and NGENTIQ_ROOT is not set`);
}
export function packageRoot() {
    if (cachedPackageRoot)
        return cachedPackageRoot;
    const fromEnv = process.env.NGENTIQ_ROOT;
    if (fromEnv) {
        cachedPackageRoot = path.resolve(fromEnv);
        return cachedPackageRoot;
    }
    cachedPackageRoot = findPackageRoot(path.dirname(fileURLToPath(import.meta.url)));
    return cachedPackageRoot;
}
/** The package sits outside the project, so the project is the one the process runs in. */
export function projectRoot() {
    if (cachedProjectRoot)
        return cachedProjectRoot;
    cachedProjectRoot = path.resolve(process.env.CLAUDE_PROJECT_DIR || process.cwd());
    return cachedProjectRoot;
}
export function resetRoots() {
    cachedPackageRoot = undefined;
    cachedProjectRoot = undefined;
}
