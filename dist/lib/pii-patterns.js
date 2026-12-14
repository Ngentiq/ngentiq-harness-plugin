// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
export const DETECTORS = {
    email: {
        // Bounded runs keep matching linear on long text that holds no `@`.
        pattern: /[a-zA-Z0-9._%+-]{1,64}@[a-zA-Z0-9.-]{1,253}\.[a-zA-Z]{2,63}/,
        replacement: '[REDACTED-EMAIL]',
    },
    cloud_access_key: {
        pattern: /(?:AKIA|ASIA)[A-Z0-9]{16}/,
        replacement: '[REDACTED-CLOUD-KEY]',
    },
    secret_assignment: {
        pattern: /((?:password|passwd|secret|token|api_key|apikey|api-key|access_key|private_key|auth_token|access_token|client_secret)\s*[:=]\s*['"`]?)[^\s'"`]{8,}/i,
        replacement: '[REDACTED-SECRET]',
    },
    web_token: {
        pattern: /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
        replacement: '[REDACTED-WEB-TOKEN]',
    },
    private_key_header: {
        // The whole block up to its END line; without an END line, the BEGIN line and the base64 lines after it.
        pattern: /-----BEGIN\s+(?:[A-Z0-9]+\s+)*PRIVATE\s+KEY(?:\s+BLOCK)?-----(?:[\s\S]*?-----END\s+(?:[A-Z0-9]+\s+)*PRIVATE\s+KEY(?:\s+BLOCK)?-----|(?:\r?\n[ \t]*[A-Za-z0-9+/=]+[ \t]*)*)/,
        replacement: '[REDACTED-PRIVATE-KEY]',
    },
    source_host_token: {
        pattern: /gh[ps]_[A-Za-z0-9_]{36,}/,
        replacement: '[REDACTED-SOURCE-HOST-TOKEN]',
    },
};
/** Longer, more specific shapes run first so a broader detector cannot split them. */
export const DETECTOR_ORDER = [
    'private_key_header',
    'web_token',
    'cloud_access_key',
    'source_host_token',
    'secret_assignment',
    'email',
];
export const DEFAULT_DETECTORS = DETECTOR_ORDER;
const ALLOWED_EMAIL_DOMAINS = [
    /@example\.com$/,
    /@example\.org$/,
    /@example\.net$/,
    /@test\.example$/,
];
const ALLOWED_EMAIL_ADDRESSES = new Set(['noreply@anthropic.com']);
export function isEmailAllowed(email) {
    return ALLOWED_EMAIL_ADDRESSES.has(email) || ALLOWED_EMAIL_DOMAINS.some((d) => d.test(email));
}
function globalCopy(pattern) {
    return new RegExp(pattern.source, `${pattern.flags}g`);
}
export function scrubText(content, options = {}) {
    const enabled = new Set(options.detectors ?? DEFAULT_DETECTORS);
    const extraAllowed = new Set(options.emailAllowlist ?? []);
    let text = content;
    for (const id of DETECTOR_ORDER) {
        if (!enabled.has(id))
            continue;
        const { pattern, replacement } = DETECTORS[id];
        const regex = globalCopy(pattern);
        if (id === 'email') {
            text = text.replace(regex, (match) => isEmailAllowed(match) || extraAllowed.has(match) ? match : replacement);
        }
        else if (id === 'secret_assignment') {
            text = text.replace(regex, (_match, keyAndSeparator) => keyAndSeparator + replacement);
        }
        else {
            text = text.replace(regex, replacement);
        }
    }
    return text;
}
