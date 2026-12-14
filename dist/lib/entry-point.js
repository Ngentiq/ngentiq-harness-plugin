// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import { fileURLToPath } from 'node:url';
import { resolveRealPath } from './path-containment.js';
export function isEntryPoint(moduleUrl) {
    const started = process.argv[1];
    if (!started)
        return false;
    return resolveRealPath(started) === resolveRealPath(fileURLToPath(moduleUrl));
}
