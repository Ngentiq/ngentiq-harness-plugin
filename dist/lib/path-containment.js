// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import fs from 'node:fs';
import path from 'node:path';
export function relativeWithin(root, target, impl = path) {
    if (!root || !target)
        return null;
    const rel = impl.relative(impl.resolve(root), impl.resolve(target));
    if (rel === '')
        return null;
    // path.win32 returns an absolute path when the target is on another drive or UNC share.
    if (impl.isAbsolute(rel))
        return null;
    if (rel === '..')
        return null;
    if (rel.startsWith('..' + impl.sep))
        return null;
    return rel;
}
export function isWithin(root, target, impl = path) {
    return relativeWithin(root, target, impl) !== null;
}
export function toPosix(p, impl = path) {
    return impl.sep === '/' ? p : p.split(impl.sep).join('/');
}
export function relativeWithinPosix(root, target, impl = path) {
    const rel = relativeWithin(root, target, impl);
    return rel === null ? null : toPosix(rel, impl);
}
export function resolveRealPath(p) {
    const abs = path.resolve(p);
    try {
        return fs.realpathSync(abs);
    }
    catch {
        return resolveThroughDeepestExistingAncestor(abs);
    }
}
export function containsRealPath(root, target) {
    const realRoot = resolveRealPath(root);
    const realTarget = resolveRealPath(target);
    return realTarget === realRoot || isWithin(realRoot, realTarget);
}
function resolveThroughDeepestExistingAncestor(abs) {
    let existing = abs;
    const tail = [];
    while (!fs.existsSync(existing)) {
        const parent = path.dirname(existing);
        if (parent === existing)
            return abs;
        tail.unshift(path.basename(existing));
        existing = parent;
    }
    try {
        return path.join(fs.realpathSync(existing), ...tail);
    }
    catch {
        return abs;
    }
}
export function pathHasPrefix(relPosix, prefix) {
    const norm = (s) => s.replace(/^\.\//, '').replace(/^\/+/, '').replace(/\/+$/, '');
    const p = norm(prefix);
    if (!p)
        return false;
    const r = norm(relPosix);
    return r === p || r.startsWith(p + '/');
}
