// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { splitWords } from './bash-readonly.js';
import { protectedBranchesAt, pushCheckAt } from './config.js';
import { gitRead, gitSetting } from './git-read.js';
import { containsRealPath } from './path-containment.js';
export const PUSH_FORM = 'git push';
const isGit = (word) => /^git(\.exe)?$/i.test(path.posix.basename(word.replace(/\\/g, '/')));
const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh']);
const GLOBALS_WITH_VALUE = new Set([
    '-C',
    '-c',
    '--git-dir',
    '--work-tree',
    '--namespace',
    '--super-prefix',
    '--config-env',
    '--exec-path',
]);
const hasShort = (args, letter) => args.some((a) => /^-[A-Za-z]+$/.test(a) && a.includes(letter));
/**
 * A word that holds `-B` of `git checkout`, with the branch name attached or not, as in
 * `-Btopic-1`. No letter before the `B` is `b`, since what follows `-b` is the name of a new branch.
 */
const CHECKOUT_B = /^-[ac-zAC-Z]*B/;
/** The same for `-C` of `git switch`, where what follows `-c` is the name of a new branch. */
const SWITCH_C = /^-[abd-zABD-Z]*C/;
/**
 * Says whether the words hold a long option, written in full or cut short. Git accepts a long
 * option cut short, so `--har` is `--hard`.
 */
const hasLong = (args, option) => args.some((a) => /^--[^=]/.test(a) && option.startsWith(a.split('=', 1)[0]));
const forced = (args) => hasLong(args, '--force') || hasShort(args, 'f');
const restoresIndexOnly = (args) => (args.includes('--staged') || hasShort(args, 'S')) && !hasLong(args, '--worktree') && !hasShort(args, 'W');
/** The first word that is no option, which names the action of `git stash` and `git worktree`. */
const firstPlainWord = (args) => args.find((a) => !a.startsWith('-'));
const PUSH_FORMS = { push: () => PUSH_FORM };
/**
 * The forms that destroy work on this machine: each discards work that is not committed, or moves
 * or removes a branch by force. The words alone decide these. `checkoutBlock` judges the
 * `git checkout` that needs a question to git.
 */
const LOCAL_FORMS = {
    reset: (args) => {
        if (hasLong(args, '--hard'))
            return 'git reset --hard';
        return hasLong(args, '--merge') ? 'git reset --merge' : null;
    },
    clean: (args) => (forced(args) ? 'git clean --force' : null),
    branch: (args) => {
        const letter = ['D', 'M', 'C'].find((l) => hasShort(args, l));
        if (letter !== undefined)
            return `git branch -${letter}`;
        return forced(args) ? 'git branch --force' : null;
    },
    checkout: (args) => {
        if (forced(args))
            return 'git checkout --force';
        if (hasShort(args, 'B') || args.some((a) => CHECKOUT_B.test(a)))
            return 'git checkout -B';
        if (args.includes('--'))
            return 'git checkout --';
        return args.includes('.') ? 'git checkout .' : null;
    },
    restore: (args) => (restoresIndexOnly(args) ? null : 'git restore'),
    switch: (args) => {
        if (forced(args))
            return 'git switch --force';
        if (hasLong(args, '--discard-changes'))
            return 'git switch --discard-changes';
        const overwrites = hasShort(args, 'C') || args.some((a) => SWITCH_C.test(a)) || hasLong(args, '--force-create');
        return overwrites ? 'git switch -C' : null;
    },
    rm: (args) => (forced(args) ? 'git rm --force' : null),
    stash: (args) => {
        const action = firstPlainWord(args);
        return action === 'drop' || action === 'clear' ? `git stash ${action}` : null;
    },
    worktree: (args) => (firstPlainWord(args) === 'remove' && forced(args) ? 'git worktree remove --force' : null),
};
const ALL_FORMS = { ...PUSH_FORMS, ...LOCAL_FORMS };
/** Finds every `git checkout`, whatever its words. */
const CHECKOUT_FORMS = { checkout: () => 'git checkout' };
/** Reads the words after a `git` word: skips global options, then checks the subcommand. */
function formAfterGit(words, forms) {
    let i = 0;
    while (i < words.length && words[i].startsWith('-')) {
        i += GLOBALS_WITH_VALUE.has(words[i]) ? 2 : 1;
    }
    const sub = words[i];
    if (sub === undefined || !Object.hasOwn(forms, sub))
        return null;
    return forms[sub](words.slice(i + 1));
}
/**
 * Splits a line into its commands at `&&`, `||`, `;`, `|`, `|&`, `&` and newlines outside quotes,
 * and keeps each operator. A `&` that belongs to a redirection, as in `2>&1` or `&>`, splits
 * nothing. Returns null on an unbalanced quote.
 */
function splitLine(line) {
    const parts = [];
    let current = '';
    let joiner = null;
    let quote = null;
    const end = (next) => {
        if (current.trim() !== '') {
            parts.push({ text: current.trim(), joiner });
            joiner = next;
        }
        else if (joiner === null || joiner === '\n') {
            // A newline after an operator only continues the line, so the operator stays the joiner.
            joiner = next;
        }
        current = '';
    };
    for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (quote === null) {
            const two = line.slice(i, i + 2);
            if (two === '&&' || two === '||' || two === '|&') {
                end(two);
                i++;
                continue;
            }
            if (c === ';' || c === '|') {
                end(c);
                continue;
            }
            if (c === '\n' || c === '\r') {
                end('\n');
                continue;
            }
            if (c === '&' && line[i - 1] !== '>' && line[i - 1] !== '<' && line[i + 1] !== '>') {
                end('&');
                continue;
            }
        }
        current += c;
        if (c === '\\' && quote !== "'" && i + 1 < line.length) {
            current += line[++i];
        }
        else if (quote === null && (c === "'" || c === '"')) {
            quote = c;
        }
        else if (c === quote) {
            quote = null;
        }
    }
    if (quote !== null)
        return null;
    end('');
    return parts;
}
/** The words of each command in the line, or null when any command does not split into plain words. */
function plainCommands(line) {
    const commands = splitLine(line)?.map((part) => part.text) ?? null;
    if (commands === null)
        return null;
    const result = [];
    for (const command of commands) {
        const split = splitWords(command);
        if (!split.ok || split.expands)
            return null;
        result.push(split.words);
    }
    return result;
}
/**
 * The script a shell is given on its command line, or null when it is given none. The flag that
 * announces the script is `-c`, alone or among other letters as in `-lc`.
 */
function scriptGivenToShell(words, shell) {
    const flag = words.findIndex((word, i) => i > shell && /^-[A-Za-z]*c[A-Za-z]*$/.test(word));
    if (flag < 0)
        return null;
    return words.slice(flag + 1).find((word) => !word.startsWith('-')) ?? null;
}
/** The script that the command at `at` runs: the words after `eval`, or the script given to a shell. */
function scriptIn(words, at) {
    const name = path.posix.basename(words[at]);
    if (name === 'eval')
        return words.slice(at + 1).join(' ');
    return SHELLS.has(name) ? scriptGivenToShell(words, at) : null;
}
/**
 * Checks one plain command. The first `git` word is the command, so a prefix such as `sudo` or
 * `VAR=x` before it is passed over, while a quoted argument that mentions git is one word and
 * never matches. A shell given a script, or `eval`, has its script checked as a line.
 */
function formInCommand(words, forms) {
    const first = words.findIndex((word) => !/^[A-Za-z_][A-Za-z0-9_]*=/.test(word));
    if (first < 0)
        return null;
    const script = scriptIn(words, first);
    if (script !== null)
        return formInLine(script, forms);
    const git = words.findIndex(isGit);
    return git < 0 ? null : formAfterGit(words.slice(git + 1), forms);
}
const isShellOrEval = (word) => {
    const name = path.posix.basename(word);
    return name === 'eval' || SHELLS.has(name);
};
/** Quoted text of these characters only is one word that the command receives as written. */
const ONE_PLAIN_WORD = /^[\w@%+=:,./-]*$/;
/** Stands for quoted text that is not one plain word. It is no command and no option. */
const QUOTED_TEXT = 'QUOTED';
/** The index of the quote mark that closes the one at `open`, or -1 when none does. */
function closingQuote(line, open) {
    if (line[open] === "'")
        return line.indexOf("'", open + 1);
    for (let i = open + 1; i < line.length; i++) {
        if (line[i] === '\\')
            i++;
        else if (line[i] === '"')
            return i;
    }
    return -1;
}
/**
 * Rewrites a line for the rough reading, so that quoted text is not read as the words of a
 * command. Text inside single quotes, and text inside double quotes that holds no `$(` and no
 * backtick, becomes one word. The script given to a shell or to `eval` stays as written, and so
 * is still read.
 *
 * The rewriting stops where a quote mark may not be a quote, and leaves the rest of the line as
 * written: at a backtick, at a here-document, at a comment, at a quote after `$`, at a quote
 * with no closing mark, and at double quotes that hold `$(` or a backtick.
 */
function withQuotedTextAsWords(line) {
    let out = '';
    let i = 0;
    while (i < line.length) {
        const c = line[i];
        if (c === '\\') {
            out += line.slice(i, i + 2);
            i += 2;
            continue;
        }
        if (c === '`' || line.startsWith('<<', i) || (c === '#' && /(^|[\s;&|()])$/.test(out)))
            break;
        if (c !== "'" && c !== '"') {
            out += c;
            i++;
            continue;
        }
        const end = closingQuote(line, i);
        if (end < 0 || out.endsWith('$'))
            break;
        const text = line.slice(i + 1, end);
        if (c === '"' && /\$\(|`/.test(text))
            break;
        // A redirection ends no command, so a shell word before one still announces a script.
        const command = out.split(/[;|(){}\n\r]|(?<![<>])&(?!>)/).pop() ?? '';
        if (command.split(/\s+/).some(isShellOrEval))
            out += line.slice(i, end + 1);
        else
            out += ONE_PLAIN_WORD.test(text) ? text : QUOTED_TEXT;
        i = end + 1;
    }
    return out + line.slice(i);
}
/**
 * For a line the shell rules here cannot read. Quoted text that runs nothing is set aside, the
 * quotes that remain are dropped, and every `git` word is checked.
 */
function formInRoughLine(line, forms) {
    for (const segment of withQuotedTextAsWords(line).split(/[;&|()<>`{}\n\r]|\$\(/)) {
        const words = segment.replace(/['"\\]/g, ' ').split(/\s+/).filter(Boolean);
        for (let i = 0; i < words.length; i++) {
            if (!isGit(words[i]))
                continue;
            const form = formAfterGit(words.slice(i + 1), forms);
            if (form !== null)
                return form;
        }
    }
    return formAcrossCuts(line, forms);
}
/** Ends a command in the rough reading. A `&` that belongs to a redirection ends none. */
const COMMAND_END = /[;|\n\r]|(?<![<>])&(?!>)/;
/** The characters at which the rough reading cuts a command apart though the command goes on. */
const CUT = /[<>`{}()&]|\$\(/;
/** A redirection with its target, such as `2>&1`, `2>/dev/null` or `> out.txt`. It is no word of the command. */
const REDIRECTION = /\d*(>>?|<)&?[ \t]*[^\s;|&(){}`$<>]*/g;
/**
 * For a command that the rough reading cut apart, as at `${REPO}`, `$(pwd)` or `2>&1`. The cut
 * parts `git` from its subcommand or its option, so the reading above finds no form. Here the
 * command is read whole: when `git` stands in it and a later word is a subcommand whose words
 * make a blocked form, the line is blocked. A misreading must never pass a blocked command.
 */
function formAcrossCuts(line, forms) {
    for (const command of withQuotedTextAsWords(line).split(COMMAND_END)) {
        if (!CUT.test(command))
            continue;
        const words = command
            .replace(REDIRECTION, ' ')
            .replace(/['"\\<>`{}()&$]/g, ' ')
            .split(/\s+/)
            .filter(Boolean);
        const git = words.findIndex(isGit);
        if (git < 0)
            continue;
        for (let i = git + 1; i < words.length; i++) {
            if (!Object.hasOwn(forms, words[i]))
                continue;
            const form = forms[words[i]](words.slice(i + 1));
            if (form !== null)
                return form;
        }
    }
    return null;
}
/** A backslash before a line break continues the line, so both go before the line is read. */
const withoutContinuations = (line) => line.replace(/\\\r?\n/g, '');
function formInLine(given, forms) {
    const line = withoutContinuations(given);
    const commands = plainCommands(line);
    if (commands === null)
        return formInRoughLine(line, forms);
    for (const words of commands) {
        const form = formInCommand(words, forms);
        if (form !== null)
            return form;
    }
    return null;
}
/**
 * Returns the first blocked git form a command line holds, such as `git push` or
 * `git reset --hard`, or null when it holds none. A form counts anywhere in the line.
 */
export function destructiveGitForm(line) {
    return formInLine(line, ALL_FORMS);
}
/**
 * Returns the first form in the line that destroys work on this machine, or null. It never returns
 * `git push`, so a line is checked for these forms whatever the push check decides. It reads the
 * words only. `localBlock` also judges the `git checkout` that needs a question to git.
 */
export function localDestructiveForm(line) {
    return formInLine(line, LOCAL_FORMS);
}
/** Says whether a command line holds `git push` anywhere, a script given to a shell included. */
export function holdsPush(line) {
    return formInLine(line, PUSH_FORMS) !== null;
}
/** `git push --recurse-submodules` values that push nothing but the named branch. */
const SUBMODULE_VALUES_THAT_PUSH_NOTHING = new Set(['no', 'check', 'false', 'off', '0']);
const PUSH_DEFAULTS_THAT_MAP_A_BRANCH = new Set(['upstream', 'tracking']);
const UNREADABLE = 'the guard cannot read it';
const NO_BRANCH = 'it names no branch';
const HEAD_PUSH = 'it pushes HEAD';
const FORCED = 'it is a forced push';
const DELETES = 'it deletes a branch';
const MANY_BRANCHES = 'it pushes more than one branch';
const TAGS = 'it pushes tags';
const OPTION_NOT_ALLOWED = 'the guard does not allow the option';
const refuse = (reason, fix) => fix === undefined ? { ok: false, reason } : { ok: false, reason, fix };
const isHead = (name) => /^(HEAD|@)([~^@].*)?$/.test(name);
const BRANCHES_PREFIX = 'refs/heads/';
const withoutBranchesPrefix = (name) => name.startsWith(BRANCHES_PREFIX) ? name.slice(BRANCHES_PREFIX.length) : name;
/** A name of plain characters only, so that no part of it can be a revision expression or a pattern. */
const isBranchName = (name) => /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(name) &&
    !name.startsWith('-') &&
    !name.includes('..') &&
    !name.startsWith('refs/');
const NO_FOLLOW_TAGS = '--no-follow-tags';
/** Options that change what `git push` prints, or make it send nothing, and never what it would send. */
const ALLOWED_PUSH_OPTIONS = new Set([
    '-u',
    '--set-upstream',
    NO_FOLLOW_TAGS,
    '--quiet',
    '--verbose',
    '--porcelain',
    '--progress',
    '--no-progress',
    '--dry-run',
]);
/** The short letters of the allowed options: upstream, quiet, verbose and dry run. */
const ALLOWED_SHORT_PUSH_OPTIONS = /^-[uqvn]+$/;
/** The reason an option of `git push` is blocked, or null for an option the guard allows. */
function pushOptionReason(option) {
    if (ALLOWED_PUSH_OPTIONS.has(option) || ALLOWED_SHORT_PUSH_OPTIONS.test(option))
        return null;
    if (/^-[A-Za-z]+$/.test(option)) {
        if (option.includes('f'))
            return FORCED;
        if (option.includes('d'))
            return DELETES;
    }
    const name = option.split('=', 1)[0];
    if (name.startsWith('--force'))
        return FORCED;
    if (name === '--delete')
        return DELETES;
    if (name === '--all' || name === '--branches' || name === '--mirror')
        return MANY_BRANCHES;
    if (name === '--tags' || name === '--follow-tags')
        return TAGS;
    return `${OPTION_NOT_ALLOWED} \`${option}\``;
}
/** Reads the one word that names what is pushed, such as `topic` or `work:main`. */
function readRefspec(spec) {
    if (spec.startsWith('+'))
        return refuse(FORCED);
    if (spec.includes('*'))
        return refuse(MANY_BRANCHES);
    const parts = spec.split(':');
    if (parts.length > 2)
        return refuse(UNREADABLE);
    const [from, to = from] = parts;
    if (from === '')
        return refuse(parts.length === 2 && to !== '' ? DELETES : UNREADABLE);
    if (to === '')
        return refuse(UNREADABLE);
    if (isHead(from) || isHead(to))
        return refuse(HEAD_PUSH);
    if (from.startsWith('refs/tags/') || to.startsWith('refs/tags/'))
        return refuse(TAGS);
    const source = withoutBranchesPrefix(from);
    const branch = withoutBranchesPrefix(to);
    if (!isBranchName(source) || !isBranchName(branch))
        return refuse(UNREADABLE);
    return {
        ok: true,
        source,
        branch,
        hasColon: parts.length === 2,
        sourceIsFull: from.startsWith(BRANCHES_PREFIX),
    };
}
/** Reads the words after `push`, each already a plain word. */
function readPushArgs(args, folder) {
    const named = [];
    let noFollowTags = false;
    for (const word of args) {
        if (!word.startsWith('-')) {
            named.push(word);
            continue;
        }
        const reason = pushOptionReason(word);
        if (reason !== null) {
            return refuse(reason, reason.startsWith(OPTION_NOT_ALLOWED) ? `Run the push without \`${word}\`.` : undefined);
        }
        if (word === NO_FOLLOW_TAGS)
            noFollowTags = true;
    }
    if (named.slice(1).includes('tag'))
        return refuse(TAGS);
    if (named.length < 2)
        return refuse(NO_BRANCH);
    if (named.length > 2)
        return refuse(MANY_BRANCHES);
    const spec = readRefspec(named[1]);
    if (!spec.ok)
        return spec;
    return { ...spec, folder, remote: named[0], noFollowTags };
}
/** Returns the text before the first redirection outside quotes, and the redirection with what follows it. */
function cutRedirection(text) {
    let quote = null;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quote === null && (c === '>' || c === '<')) {
            // A file descriptor number or `&` written before the operator belongs to the redirection.
            const before = /(?:^|\s)(\d+|&)$/.exec(text.slice(0, i));
            const start = before === null ? i : i - before[1].length;
            return { head: text.slice(0, start).trim(), tail: text.slice(start) };
        }
        if (c === '\\' && quote !== "'")
            i++;
        else if (quote === null && (c === "'" || c === '"'))
            quote = c;
        else if (c === quote)
            quote = null;
    }
    return { head: text, tail: '' };
}
/**
 * Says whether the text holds redirections and nothing else. The shell takes a word that follows
 * a redirection as one more argument of the command, so `git push origin topic 2>&1 main` pushes
 * `main` too.
 */
function holdsOnlyRedirections(text) {
    const words = splitRawWords(text);
    if (words === null)
        return false;
    for (let i = 0; i < words.length; i++) {
        const redirection = /^(?:\d+|&)?(?:>>|>&|>\||>|<&|<)(.*)$/.exec(words[i]);
        if (redirection === null)
            return false;
        const target = redirection[1] === '' ? words[++i] : redirection[1];
        if (target === undefined || /^[<>(]/.test(target))
            return false;
    }
    return true;
}
/** Splits one command at whitespace outside quotes and keeps each word as written. Null on an unbalanced quote. */
function splitRawWords(text) {
    const words = [];
    let current = '';
    let quote = null;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quote === null && /\s/.test(c)) {
            if (current !== '')
                words.push(current);
            current = '';
            continue;
        }
        current += c;
        if (c === '\\' && quote !== "'" && i + 1 < text.length)
            current += text[++i];
        else if (quote === null && (c === "'" || c === '"'))
            quote = c;
        else if (c === quote)
            quote = null;
    }
    if (quote !== null)
        return null;
    if (current !== '')
        words.push(current);
    return words;
}
function cook(raw) {
    const split = splitWords(raw);
    if (!split.ok || split.words.length !== 1)
        return null;
    return { word: split.words[0], plain: !split.expands };
}
const plainWord = (raw) => {
    const cooked = cook(raw);
    return cooked !== null && cooked.plain ? cooked.word : null;
};
/** A value with one of these is split into words, or matched against file names, when it stands outside quotes. */
const SPLITS_OUTSIDE_QUOTES = /[\s*?[]/;
/**
 * Works out the folder a word after `-C` names. It resolves `~` and `~/path` at the start of the
 * word, and `$HOME`, `${HOME}` and `"$HOME/path"`, to the given home folder. Returns null for a
 * word whose value is not on the line, such as another variable or a substitution.
 */
export function resolveFolder(raw, home) {
    const written = plainWord(raw);
    if (written !== null)
        return written;
    const afterHome = (rest) => {
        if (rest === '')
            return home;
        const plain = rest.startsWith('/') ? plainWord(rest) : null;
        return plain === null ? null : home + plain;
    };
    if (raw === '~' || raw.startsWith('~/'))
        return afterHome(raw.slice(1));
    const variable = /^(\$HOME|\$\{HOME\})(?=\/|$)/.exec(raw);
    if (variable !== null) {
        return SPLITS_OUTSIDE_QUOTES.test(home) ? null : afterHome(raw.slice(variable[0].length));
    }
    const quoted = /^"(?:\$HOME|\$\{HOME\})((?:\/[^"$`\\]*)?)"$/.exec(raw);
    return quoted === null ? null : home + quoted[1];
}
const ALLOWED_BEFORE_PUSH = new Set(['add', 'commit', 'status', 'diff', 'log', 'fetch', 'pull']);
const JOINERS_BEFORE_PUSH = new Set(['&&', '||', ';', '\n']);
const OWN_COMMAND = 'Run the push as its own command.';
const BEFORE_PUSH_FIX = `${OWN_COMMAND} Before a push on one line, only \`git add\`, \`git commit\`, \`git status\`, ` +
    '`git diff`, `git log`, `git fetch` and `git pull` may stand, in plain words.';
const WRITE_IT_OUT = 'Write the remote and the branch out. `git branch --show-current` prints the name of the current branch.';
const OTHER = { kind: 'other' };
/** Reads a command that does not start with `git`. */
function readOtherPart(text, raws, home) {
    const name = path.posix.basename(plainWord(raws[0]) ?? raws[0]);
    if (name === 'cd') {
        return { kind: 'cd', target: raws.length === 2 && resolveFolder(raws[1], home) !== null ? raws[1] : null };
    }
    if (!holdsPush(text))
        return OTHER;
    if (name === 'eval' || SHELLS.has(name)) {
        return {
            kind: 'hidden',
            refusal: refuse(`the push is inside a script given to \`${name}\``, 'Run the push directly, as its own command.'),
        };
    }
    const git = raws.findIndex((raw) => isGit(plainWord(raw) ?? ''));
    if (git <= 0)
        return OTHER;
    return {
        kind: 'hidden',
        refusal: refuse(`\`${raws.slice(0, git).join(' ')}\` stands before \`git\``, `Run the push without it: \`${raws.slice(git).join(' ')}\`.`),
    };
}
/** Reads one command of a line. `home` is the folder that `~` and `$HOME` stand for. */
function readPart(text, home) {
    const { head, tail } = cutRedirection(text);
    const raws = splitRawWords(head);
    if (raws === null || raws.length === 0)
        return OTHER;
    if (!isGit(plainWord(raws[0]) ?? ''))
        return readOtherPart(text, raws, home);
    let next = 1;
    let folder = null;
    let folderRead = true;
    if (raws[next] === '-C' && raws[next + 1] !== undefined) {
        folder = resolveFolder(raws[next + 1], home);
        folderRead = folder !== null;
        next += 2;
    }
    const sub = raws[next] === undefined ? null : plainWord(raws[next]);
    if (sub === 'push') {
        const push = (reading) => ({
            kind: 'push',
            reading,
            folder,
            rest: [...raws.slice(next), tail].filter(Boolean).join(' '),
            tail,
        });
        if (!holdsOnlyRedirections(tail)) {
            return push(refuse('a word follows a redirection on the push, and the shell would take it as one more thing to push', 'Put the redirection after the last word of the push.'));
        }
        if (!folderRead) {
            return push(refuse(`the guard cannot work out the folder \`${raws[next - 1]}\` after \`-C\``, 'Write the folder with `~` or in full.'));
        }
        const args = [];
        for (const raw of raws.slice(next + 1)) {
            const word = plainWord(raw);
            if (word === null) {
                const valueElsewhere = /[$`]/.test(raw) || raw.startsWith('~');
                return push(valueElsewhere
                    ? refuse(`the guard cannot know the value of \`${raw}\``, WRITE_IT_OUT)
                    : refuse(UNREADABLE));
            }
            args.push(word);
        }
        return push(readPushArgs(args, folder));
    }
    if (sub !== null && !sub.startsWith('-')) {
        const plain = raws.slice(next + 1).every((raw) => plainWord(raw) !== null);
        return { kind: 'git', allowed: ALLOWED_BEFORE_PUSH.has(sub) && folderRead && tail === '' && plain };
    }
    // Something other than one `-C <folder>` stands between `git` and its subcommand.
    const words = raws.map((raw) => cook(raw)?.word ?? raw);
    if (formAfterGit(words.slice(1), PUSH_FORMS) === null)
        return { kind: 'git', allowed: false };
    const option = words[next];
    return {
        kind: 'push',
        reading: refuse(option === '-C'
            ? 'the guard allows one `-C <folder>` before `push`, and the command has two'
            : `the guard does not allow the git option \`${option}\` before \`push\``, 'Run the push without that option.'),
        folder,
        rest: '',
        tail,
    };
}
const brief = (text) => {
    const line = text.split('\n', 1)[0];
    return line.length > 60 ? `${line.slice(0, 60)} ...` : line;
};
/**
 * Reads a command line that holds `git push`. The push may share the line: before it only the
 * commands of `ALLOWED_BEFORE_PUSH` may stand, and after it anything but another push.
 */
function readLine(line, home) {
    const unreadable = { reading: refuse(UNREADABLE), folder: null };
    const parts = splitLine(line);
    if (parts === null)
        return unreadable;
    const reads = parts.map((part) => readPart(part.text, home));
    const at = reads.findIndex((read) => read.kind === 'push' || read.kind === 'hidden');
    if (at < 0)
        return unreadable;
    const found = reads[at];
    if (found.kind === 'hidden')
        return { reading: found.refusal, folder: null };
    if (found.kind !== 'push')
        return unreadable;
    const done = (reading) => ({ reading, folder: found.folder });
    for (let i = 0; i < at; i++) {
        const before = reads[i];
        if (before.kind === 'cd') {
            const exact = before.target !== null && found.folder === null && found.rest !== '';
            const form = exact ? `git -C ${before.target} ${found.rest}` : 'git -C <folder> push <remote> <branch>';
            return done(refuse('`cd` stands before the push, and the guard cannot follow it to the repository', `Name the folder on the push itself: \`${form}\`.`));
        }
        if (before.kind !== 'git' || !before.allowed) {
            return done(refuse(`\`${brief(parts[i].text)}\` stands before the push, and the guard allows only a few commands there`, BEFORE_PUSH_FIX));
        }
        if (!JOINERS_BEFORE_PUSH.has(parts[i + 1].joiner ?? '')) {
            return done(refuse('a pipe or `&` joins the push to the command before it', OWN_COMMAND));
        }
    }
    if (!found.reading.ok)
        return done(found.reading);
    const after = [found.tail, ...parts.slice(at + 1).map((part) => part.text)].join('\n');
    if (holdsPush(after)) {
        return done(refuse('the line holds more than one push', 'Run each push as its own command.'));
    }
    return done(found.reading);
}
const homeOf = (env) => env.HOME || os.homedir();
/**
 * Reads a command line that holds `git push`. The form it reads is `git push <remote> <branch>`,
 * with the options of `ALLOWED_PUSH_OPTIONS` and one `git -C <folder>` allowed. `branch` is the
 * branch pushed to, so `work:main` gives `main`, and a leading `refs/heads/` is dropped. `source`
 * is the local name pushed. Any other line gives the reason it is blocked.
 */
export function readPush(line, home = os.homedir()) {
    return readLine(line, home).reading;
}
const escapeForRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/**
 * Says whether a list of protected branches covers a branch. An empty list covers every branch.
 * A `*` in an entry matches any run of characters, slashes included. An entry with no `*` matches
 * that exact name.
 */
export function isProtected(branch, list) {
    if (list.length === 0)
        return true;
    return list.some((entry) => new RegExp(`^${entry.split('*').map(escapeForRegExp).join('.*')}$`, 's').test(branch));
}
/** The branches the guard protects in a repository that no `git.protected_branches` list covers. */
export const DEFAULT_PROTECTED_BRANCHES = ['main', 'master'];
const unreadableList = (error) => ({
    ok: false,
    reason: `${error}, so the guard cannot read the protected branches`,
    next: 'Ask the user to repair that file, or to run the push themselves.',
});
/**
 * Chooses the list of protected branches for a push from the given folder. The target repository
 * is the one that holds the folder. Its own `git.protected_branches` applies when it has entries.
 * Otherwise the list of the install root applies, when the repository sits under the install
 * root. With neither list, the default branches are protected, so a project that was never set
 * up still keeps an agent off `main` and `master` and lets it push its own branch. With no
 * repository to find, the push is blocked.
 */
export function choosePushList(folder, installRoot) {
    const top = gitRead('rev-parse', ['--show-toplevel'], folder);
    if (!top.ok || top.stdout === '') {
        return {
            ok: false,
            reason: `the guard cannot work out which repository the push targets from the folder ${folder}`,
            next: 'Run the push from a folder inside the repository, or name the repository with `git -C <folder>`.',
        };
    }
    const repository = path.resolve(top.stdout);
    const own = protectedBranchesAt(repository);
    if (own.error)
        return unreadableList(own.error);
    if (own.list.length > 0)
        return { ok: true, repository, list: own.list, from: own.file };
    if (containsRealPath(installRoot, repository)) {
        const shared = protectedBranchesAt(installRoot);
        if (shared.error)
            return unreadableList(shared.error);
        if (shared.list.length > 0)
            return { ok: true, repository, list: shared.list, from: shared.file };
    }
    return { ok: true, repository, list: [...DEFAULT_PROTECTED_BRANCHES], from: own.file, byDefault: true };
}
const ALLOWED_PUSH = 'The guard passes a push of the form `git push <remote> <branch>`, with the remote and the ' +
    'branch written out, to a branch that is not protected. `git -C <folder>` is allowed, and so ' +
    'are `-u`, `--no-follow-tags`, `--dry-run` and the options that change only what is printed. ' +
    'The user can run any other push.';
const ASK_THE_USER = 'Ask the user to change that setting, or to run the push themselves.';
/**
 * Checks the git settings that change which branches or tags a push sends. Git reads them in the
 * given repository, so the guard does too. Returns the block for the first setting that would
 * send more than the push names, or send it elsewhere, and null when none does. A setting the
 * guard cannot read blocks the push.
 */
export function pushSettingsBlock(push, repository, env) {
    const unreadable = [];
    const read = (key, kind) => {
        const result = gitSetting(key, repository, kind, env);
        if (result.ok)
            return result.values;
        unreadable.push({
            reason: `the guard cannot read the git setting \`${key}\`: ${result.error}`,
            next: ASK_THE_USER,
        });
        return [];
    };
    /** Git uses the last value of a setting that holds one value. */
    const last = (key, kind) => read(key, kind).at(-1);
    const mirrorKey = `remote.${push.remote}.mirror`;
    const mirror = last(mirrorKey, 'bool');
    const submodules = last('push.recurseSubmodules', 'text');
    const recurse = submodules === undefined ? last('submodule.recurse', 'bool') : undefined;
    const followTags = push.noFollowTags ? undefined : last('push.followTags', 'bool');
    const mappingKey = `remote.${push.remote}.push`;
    const mapping = push.hasColon ? [] : read(mappingKey, 'text');
    const pushDefault = push.hasColon ? undefined : last('push.default', 'text');
    if (unreadable.length > 0)
        return unreadable[0];
    if (mirror === 'true') {
        return {
            reason: `\`${mirrorKey}\` is true, so a push to \`${push.remote}\` sends every branch and tag`,
            next: ASK_THE_USER,
        };
    }
    if (submodules !== undefined && !SUBMODULE_VALUES_THAT_PUSH_NOTHING.has(submodules.toLowerCase())) {
        return {
            reason: `\`push.recurseSubmodules\` is \`${submodules}\`, so the push also pushes submodules, which the guard does not judge`,
            next: ASK_THE_USER,
        };
    }
    if (recurse === 'true') {
        return {
            reason: '`submodule.recurse` is true, so the push also pushes submodules, which the guard does not judge',
            next: ASK_THE_USER,
        };
    }
    if (followTags === 'true') {
        return {
            reason: '`push.followTags` is true, so the push also sends tags',
            next: `Add \`${NO_FOLLOW_TAGS}\` to the push.`,
        };
    }
    const withColon = 'Write the branch on both sides of a colon, which git takes as written: ' +
        `\`git push ${push.remote} ${push.source}:${push.branch}\`.`;
    if (mapping.length > 0) {
        return {
            reason: `\`${mappingKey}\` is \`${mapping.join('`, `')}\`, so git may send \`${push.source}\` to another branch`,
            next: withColon,
        };
    }
    if (pushDefault !== undefined && PUSH_DEFAULTS_THAT_MAP_A_BRANCH.has(pushDefault.toLowerCase())) {
        return {
            reason: `\`push.default\` is \`${pushDefault}\`, so git sends \`${push.source}\` to the branch it tracks`,
            next: withColon,
        };
    }
    return null;
}
/**
 * Judges a command line that holds `git push`. `cwd` is the folder the command runs in and
 * `installRoot` is the folder the session started in. `env` is the environment the push will run
 * in, which decides the settings files git reads. Returns null to pass the push, or the reason it
 * is blocked and the next step for the agent.
 */
export function pushBlock(line, cwd, installRoot, env = process.env) {
    const reading = readPush(line, homeOf(env));
    if (!reading.ok)
        return { reason: reading.reason, next: reading.fix ?? ALLOWED_PUSH };
    const folder = reading.folder === null ? cwd : path.resolve(cwd, reading.folder);
    const choice = choosePushList(folder, installRoot);
    if (!choice.ok)
        return { reason: choice.reason, next: choice.next };
    const { repository } = choice;
    const { remote, source, branch } = reading;
    if (isProtected(branch, choice.list)) {
        if (choice.byDefault) {
            return {
                reason: `\`${branch}\` is protected by default, because no \`git.protected_branches\` list ` +
                    `covers the repository at ${repository}`,
                next: `Push a branch that is not protected, or ask the user to push \`${branch}\`. ` +
                    `A project whose main branch has another name lists it under \`git.protected_branches\` ` +
                    `in ${choice.from}, and \`/ngentiq:nq-setup\` writes that list.`,
                repository,
            };
        }
        return {
            reason: `\`${branch}\` is a protected branch, listed in ${choice.from}`,
            next: `Push a branch that is not protected, or ask the user to push \`${branch}\`.`,
            repository,
        };
    }
    // A tag or a commit id can stand where the branch name does, and only git can tell them apart.
    const refExists = (ref) => gitRead('rev-parse', ['--verify', '--quiet', ref], repository).ok;
    if (!refExists(`${BRANCHES_PREFIX}${source}`)) {
        return {
            reason: `\`${source}\` is not a local branch, and the guard passes a push of a branch only`,
            next: ALLOWED_PUSH,
            repository,
        };
    }
    if (!reading.sourceIsFull && refExists(`refs/tags/${source}`)) {
        const full = `${BRANCHES_PREFIX}${source}${reading.hasColon ? `:${branch}` : ''}`;
        return {
            reason: `\`${source}\` is both a branch and a tag, and git refuses to choose between them`,
            next: `Name the branch in full: \`git push ${remote} ${full}\`.`,
            repository,
        };
    }
    const settings = pushSettingsBlock(reading, repository, env);
    return settings === null ? null : { ...settings, repository };
}
/**
 * Reads the switch `git.push_check` for a push from the given folder. The target repository's own
 * value applies when it has one. Otherwise the value of the install root applies, when the
 * repository sits under the install root. With neither, or with no repository to find, the push
 * check is on.
 */
export function choosePushSwitch(folder, installRoot) {
    const top = gitRead('rev-parse', ['--show-toplevel'], folder);
    if (!top.ok || top.stdout === '')
        return { on: true };
    const repository = path.resolve(top.stdout);
    const own = pushCheckAt(repository);
    if (own.value !== undefined)
        return own.value ? { on: true } : { on: false, from: own.file };
    if (!containsRealPath(installRoot, repository))
        return { on: true };
    const shared = pushCheckAt(installRoot);
    return shared.value === false ? { on: false, from: shared.file } : { on: true };
}
/**
 * Decides a command line that holds `git push`. With the push check off for the target
 * repository, the push passes unjudged and the verdict carries a notice for the person. The
 * target repository is the one that `git -C <folder>` names on the push, when the guard can read
 * that folder, and otherwise the one that holds `cwd`.
 */
export function pushVerdict(line, cwd, installRoot, env = process.env) {
    const { folder } = readLine(line, homeOf(env));
    const pushSwitch = choosePushSwitch(folder === null ? cwd : path.resolve(cwd, folder), installRoot);
    if (!pushSwitch.on) {
        return {
            pass: true,
            notice: `The push check is off, because \`git.push_check\` is false in ${pushSwitch.from}. ` +
                'The guard passed this push without judging it.',
        };
    }
    const block = pushBlock(line, cwd, installRoot, env);
    return block === null ? { pass: true } : { pass: false, block };
}
const DESTROYS_WORK = 'it can destroy work';
const ASK_THE_USER_TO_RUN = 'Ask the user. The user can run it themselves.';
const SWITCH_WITHOUT_FORCE = 'Commit or stash the changes, then run `git switch <branch>`.';
const SWITCH_TO_THE_BRANCH = 'Run `git switch <branch>`.';
/** The safe command for each form that has one. Every other form gets `ASK_THE_USER_TO_RUN`. */
const SAFE_COMMANDS = {
    'git switch --force': SWITCH_WITHOUT_FORCE,
    'git switch --discard-changes': SWITCH_WITHOUT_FORCE,
    'git checkout --force': 'Commit or stash the changes, then run `git checkout <branch>`.',
    'git checkout -B': SWITCH_TO_THE_BRANCH,
    'git switch -C': SWITCH_TO_THE_BRANCH,
    'git worktree remove --force': 'Run `git worktree remove <path>`, and report what git refuses.',
    'git rm --force': 'Run `git rm <file>`.',
    'git branch -D': 'Run `git branch -d <branch>`, and report what git refuses.',
};
const CHECKOUT_OF_A_FILE = 'git checkout <file>';
const CHECKOUT_OF_FILES_FROM_A_COMMIT = 'git checkout <commit> <file>';
const CHECKOUT_IN_FULL = 'Run the checkout as its own command, with the folder and the name written in full: ' +
    '`git -C <folder> checkout <name>`.';
/** The block for a `git checkout` that the guard cannot judge. */
const cannotJudge = (reason) => ({ form: 'git checkout', reason, next: CHECKOUT_IN_FULL });
/** A command that moves to another folder or sets a git variable, so that a later `git` runs elsewhere. */
const RUNS_GIT_ELSEWHERE = /(^|[\s({])(cd|pushd|popd)(\s|$)|\bGIT_\w+=/;
const CREATES_OR_DETACHES = new Set(['--track', '--orphan', '--detach']);
/** Git refuses each of these options on a checkout that names files, so the command overwrites none. */
const createsOrDetaches = (args) => hasShort(args, 'b') || hasShort(args, 't') || args.some((a) => CREATES_OR_DETACHES.has(a.split('=', 1)[0]));
/**
 * Judges `git checkout <name>` by asking git in the folder the command runs in. A name that is a
 * commit, a branch or a tag passes, since git then switches to it. A name that is no commit and
 * is a file or a folder that exists, or that git tracks, is blocked. The questions only read.
 */
function checkoutNameBlock(name, folder, env) {
    const inside = gitRead('rev-parse', ['--is-inside-work-tree'], folder, env);
    if (!inside.ok || inside.stdout !== 'true') {
        return cannotJudge(`the guard cannot ask git what \`${name}\` names, because the folder ${folder} is not inside a repository`);
    }
    if (gitRead('rev-parse', ['--verify', '--quiet', `${name}^{commit}`], folder, env).ok)
        return null;
    const tracked = gitRead('ls-files', ['--', name], folder, env);
    if (!tracked.ok)
        return cannotJudge(`git cannot say whether \`${name}\` names a file: ${tracked.error}`);
    if (tracked.stdout === '' && !fs.existsSync(path.resolve(folder, name)))
        return null;
    return {
        form: CHECKOUT_OF_A_FILE,
        reason: `\`${name}\` names no commit and names a file or a folder, so the command overwrites the changes there`,
        next: ASK_THE_USER_TO_RUN,
    };
}
/** Returns the text before a comment. A `#` starts a comment only at the start of a word, outside quotes. */
function withoutComment(text) {
    let quote = null;
    let wordStart = true;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quote === null && wordStart && c === '#')
            return text.slice(0, i);
        wordStart = quote === null && /\s/.test(c);
        if (c === '\\' && quote !== "'")
            i++;
        else if (quote === null && (c === "'" || c === '"'))
            quote = c;
        else if (c === quote)
            quote = null;
    }
    return text;
}
/**
 * Says whether one command is `git checkout` with a folder after `-C` whose value is not on the
 * line. The rough reading cuts such a folder apart and loses the checkout. A substitution may
 * hold spaces, so after one a `checkout` word counts wherever it stands.
 */
function holdsCheckoutInUnknownFolder(text) {
    const raws = splitRawWords(text);
    if (raws === null || raws.length < 4 || raws[1] !== '-C' || !isGit(plainWord(raws[0]) ?? ''))
        return false;
    if (plainWord(raws[2]) !== null)
        return false;
    const after = /\$\(|`/.test(raws[2]) ? raws.slice(3) : [raws[3]];
    return after.some((raw) => plainWord(raw) === 'checkout');
}
/**
 * Judges one command of a line that holds `git checkout`. The form it reads is
 * `git checkout <words>`, with one `git -C <folder>` allowed, and redirections and a comment
 * after the last word. A script given to a shell or to `eval` is judged as a line. Any other command is blocked.
 * `moved` says that an earlier command of the line makes git run in a folder the guard cannot know.
 */
function checkoutInPart(text, cwd, env, moved) {
    const unreadable = cannotJudge(UNREADABLE);
    const { head, tail } = cutRedirection(withoutComment(text));
    const raws = splitRawWords(head);
    if (raws === null || raws.length === 0 || !holdsOnlyRedirections(tail))
        return unreadable;
    const words = raws.map(plainWord);
    const isPlain = (word) => word !== null;
    if (words[0] === null)
        return unreadable;
    if (!isGit(words[0])) {
        const plain = words.filter(isPlain);
        const script = plain.length < words.length ? null : scriptIn(plain, 0);
        return script === null ? unreadable : checkoutBlock(script, cwd, env, moved);
    }
    const hasFolder = words[1] === '-C' && raws[2] !== undefined;
    const sub = hasFolder ? 3 : 1;
    if (words[sub] !== 'checkout')
        return unreadable;
    const args = words.slice(sub + 1);
    const known = args.filter(isPlain);
    if (createsOrDetaches(known))
        return null;
    const unknown = args.indexOf(null);
    if (unknown >= 0)
        return cannotJudge(`the guard cannot know the value of \`${raws[sub + 1 + unknown]}\``);
    const names = known.filter((word) => !word.startsWith('-'));
    if (names.length === 0)
        return null;
    if (names.length > 1) {
        return {
            form: CHECKOUT_OF_FILES_FROM_A_COMMIT,
            reason: 'with two or more names it overwrites files',
            next: ASK_THE_USER_TO_RUN,
        };
    }
    if (moved) {
        return cannotJudge('a command before it moves to another folder or sets a git variable, ' +
            'and the guard cannot follow that to the repository');
    }
    const folder = hasFolder ? resolveFolder(raws[2], homeOf(env)) : '.';
    if (folder === null)
        return cannotJudge(`the guard cannot work out the folder \`${raws[2]}\` after \`-C\``);
    return checkoutNameBlock(names[0], path.resolve(cwd, folder), env);
}
/**
 * Judges every `git checkout` of a line whose words alone do not decide it. A checkout with two
 * or more plain words overwrites files, and one with a single plain word is judged by asking git.
 * A checkout that creates a branch or detaches passes. A checkout the guard cannot read, or
 * cannot ask git about, is blocked.
 */
function checkoutBlock(line, cwd, env, moved = false) {
    const holdsCheckout = (text) => formInLine(text, CHECKOUT_FORMS) !== null || holdsCheckoutInUnknownFolder(text);
    const parts = splitLine(line);
    if (parts === null)
        return holdsCheckout(line) ? cannotJudge(UNREADABLE) : null;
    let elsewhere = moved;
    for (const { text } of parts) {
        if (holdsCheckout(text)) {
            const block = checkoutInPart(text, cwd, env, elsewhere);
            if (block !== null)
                return block;
        }
        if (RUNS_GIT_ELSEWHERE.test(text))
            elsewhere = true;
    }
    return null;
}
/**
 * Judges a command line for the forms that destroy work on this machine. `cwd` is the folder the
 * command runs in, and `env` is the environment it will run in. Returns null to pass the line, or
 * the blocked form with the reason and the next step for the agent.
 */
export function localBlock(line, cwd, env = process.env) {
    const form = localDestructiveForm(line);
    if (form === null)
        return checkoutBlock(line, cwd, env);
    const next = Object.hasOwn(SAFE_COMMANDS, form) ? SAFE_COMMANDS[form] : ASK_THE_USER_TO_RUN;
    return { form, reason: DESTROYS_WORK, next };
}
