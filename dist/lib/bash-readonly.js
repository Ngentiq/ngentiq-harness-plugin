// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
/** Outside quotes, each of these starts another command, a redirection or a subshell. */
const OPERATORS = ';&|<>`()';
/** Outside quotes, each of these makes the shell expand the word before the command sees it. */
const EXPANSION = '*?[{$~';
/** Inside double quotes, a backslash escapes only these. */
const DOUBLE_QUOTE_ESCAPES = '$`"\\';
const isNewline = (c) => c === '\n' || c === '\r';
/** The shell expands `~` at the start of a word and after `=` or `:`, as in `--dir=~/x`. */
const tildeExpands = (before) => !before || /[=:]$/.test(before);
/**
 * Splits a command line into words the way the shell would, or gives the reason it will not.
 * `expands` is true when an unquoted, unescaped character would make the shell expand a word.
 * `substitutes` is true when that expansion is a `$` or a `~`, which puts in a value from outside
 * the command line, such as a variable or the home folder.
 */
export function splitWords(command) {
    const words = [];
    let current = null;
    let expands = false;
    let substitutes = false;
    const fail = (reason) => ({ ok: false, reason });
    for (let i = 0; i < command.length; i++) {
        const c = command[i];
        if (c === ' ' || c === '\t') {
            if (current !== null)
                words.push(current);
            current = null;
        }
        else if (c === "'") {
            const end = command.indexOf("'", i + 1);
            if (end < 0)
                return fail('an unterminated single quote');
            current = (current ?? '') + command.slice(i + 1, end);
            i = end;
        }
        else if (c === '"') {
            let span = '';
            let j = i + 1;
            for (; j < command.length && command[j] !== '"'; j++) {
                const d = command[j];
                if (d === '$' || d === '`')
                    return fail('`$` or a backtick inside double quotes');
                if (d === '\\' && j + 1 < command.length && DOUBLE_QUOTE_ESCAPES.includes(command[j + 1])) {
                    span += command[j + 1];
                    j++;
                }
                else {
                    span += d;
                }
            }
            if (j >= command.length)
                return fail('an unterminated double quote');
            current = (current ?? '') + span;
            i = j;
        }
        else if (c === '\\') {
            if (i + 1 >= command.length)
                return fail('a trailing backslash');
            if (isNewline(command[i + 1]))
                return fail('a newline');
            current = (current ?? '') + command[i + 1];
            i++;
        }
        else if (isNewline(c)) {
            return fail('a newline');
        }
        else if (OPERATORS.includes(c)) {
            return fail(`\`${c}\` outside quotes`);
        }
        else {
            if (EXPANSION.includes(c) && (c !== '~' || tildeExpands(current))) {
                expands = true;
                if (c === '$' || c === '~')
                    substitutes = true;
            }
            current = (current ?? '') + c;
        }
    }
    if (current !== null)
        words.push(current);
    return { ok: true, words, expands, substitutes };
}
