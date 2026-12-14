// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
export const DENY_EXIT_CODE = 2;
const DENY_EXIT_FALLBACK_MS = 100;
export function deny(msg) {
    process.stderr.write(msg, () => process.exit(DENY_EXIT_CODE));
    // The write callback may never fire, so exit on a timer as well.
    setTimeout(() => process.exit(DENY_EXIT_CODE), DENY_EXIT_FALLBACK_MS);
}
export function failureMessage(name, err, onError) {
    const msg = err instanceof Error ? err.message : String(err);
    return onError === 'deny'
        ? `[ngentiq] ${name} failed: ${msg}; the call is denied until the cause is fixed`
        : `[ngentiq] ${name} failed: ${msg}; it was skipped this time and the session goes on without it until the cause is fixed. Tell the user.`;
}
function report(name, event, onError, err) {
    const text = failureMessage(name, err, onError);
    if (onError === 'deny') {
        deny(`${text}\n`);
        return;
    }
    if (event === 'SessionEnd') {
        process.stderr.write(`${text}\n`);
        process.exitCode = 1;
        return;
    }
    if (event === 'Stop') {
        process.stdout.write(JSON.stringify({ systemMessage: text }) + '\n');
        return;
    }
    process.stdout.write(JSON.stringify({
        systemMessage: text,
        hookSpecificOutput: { hookEventName: event, additionalContext: text },
    }) + '\n');
}
export async function runHook(name, event, main, opts) {
    try {
        await main();
    }
    catch (err) {
        report(name, event, opts.onError, err);
    }
}
