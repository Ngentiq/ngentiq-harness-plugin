// Copyright (c) 2026 Ngentiq LLC. All rights reserved.

// Installs this plugin into Antigravity, Codex, or Grok Build (Cursor).
// Usage: node install.mjs <antigravity|codex|grok|cursor> [--global | --project <dir>]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const USAGE = 'node install.mjs <antigravity|codex|grok|cursor> [--global | --project <dir>]';

function resolvePluginRoot() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  if (fs.existsSync(path.join(here, 'plugin.json'))) return here;
  const parent = path.resolve(here, '..');
  if (fs.existsSync(path.join(parent, 'plugin.json'))) return parent;
  throw new Error(`plugin.json not found in ${here} or ${parent}`);
}

function readJsonOrDefault(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function linkSkill(source, target) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (fs.existsSync(target) || fs.lstatSync(target, { throwIfNoEntry: false })) {
    fs.rmSync(target, { recursive: true, force: true });
  }
  try {
    fs.symlinkSync(source, target, 'dir');
  } catch {
    fs.cpSync(source, target, { recursive: true });
  }
}

function listSkillDirs(pluginRoot) {
  const skillsRoot = path.join(pluginRoot, 'skills');
  if (!fs.existsSync(skillsRoot)) return [];
  return fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(skillsRoot, entry.name, 'SKILL.md')))
    .map((entry) => entry.name)
    .sort();
}

function installAntigravity(pluginRoot, scopeDir) {
  const configFile = path.join(scopeDir, 'plugins.json');
  const config = readJsonOrDefault(configFile, { entries: [] });
  if (!Array.isArray(config.entries)) config.entries = [];
  const parentDir = path.dirname(pluginRoot);
  const pluginDirName = path.basename(pluginRoot);
  const exists = config.entries.some(
    (entry) =>
      entry &&
      entry.path === parentDir &&
      Array.isArray(entry.include_only) &&
      entry.include_only.includes(pluginDirName),
  );
  if (!exists) {
    config.entries.push({ path: parentDir, include_only: [pluginDirName] });
    writeJson(configFile, config);
  }
  return [`Registered plugin in ${configFile}`];
}

function installCodex(pluginRoot, isGlobal, targetRoot, homeDir) {
  const skillsDest = isGlobal ? path.join(homeDir, '.codex', 'skills') : path.join(targetRoot, '.agents', 'skills');
  const skills = listSkillDirs(pluginRoot);
  for (const name of skills) {
    linkSkill(path.join(pluginRoot, 'skills', name), path.join(skillsDest, name));
  }
  const notes = [`Installed ${skills.length} skill(s) into ${skillsDest}`];

  const guardPath = path.join(pluginRoot, 'dist', 'hooks', 'git-guard.js');
  if (fs.existsSync(guardPath)) {
    const hooksFile = isGlobal ? path.join(homeDir, '.codex', 'hooks.json') : path.join(targetRoot, '.codex', 'hooks.json');
    const config = readJsonOrDefault(hooksFile, { hooks: {} });
    if (!config.hooks || typeof config.hooks !== 'object') config.hooks = {};
    if (!Array.isArray(config.hooks.PreToolUse)) config.hooks.PreToolUse = [];
    const command = `node ${guardPath}`;
    const alreadyRegistered = config.hooks.PreToolUse.some(
      (group) =>
        group &&
        group.matcher === 'Bash' &&
        Array.isArray(group.hooks) &&
        group.hooks.some((hook) => hook && hook.command === command),
    );
    if (!alreadyRegistered) {
      config.hooks.PreToolUse.push({
        matcher: 'Bash',
        hooks: [{ type: 'command', command, timeout: 5 }],
      });
      writeJson(hooksFile, config);
    }
    notes.push(`Registered git-guard in ${hooksFile}`);
    notes.push('In Codex, mark this workspace trusted in your Codex config and approve the hook with /hooks.');
  }
  return notes;
}

function installCursor(pluginRoot, isGlobal, targetRoot, homeDir) {
  const baseDir = isGlobal ? path.join(homeDir, '.cursor') : path.join(targetRoot, '.cursor');
  const skillsDest = path.join(baseDir, 'skills');
  const skills = listSkillDirs(pluginRoot);
  for (const name of skills) {
    linkSkill(path.join(pluginRoot, 'skills', name), path.join(skillsDest, name));
  }
  const notes = [`Installed ${skills.length} skill(s) into ${skillsDest}`];

  const guardPath = path.join(pluginRoot, 'hooks', 'cursor-git-guard.mjs');
  if (fs.existsSync(guardPath)) {
    const hooksFile = path.join(baseDir, 'hooks.json');
    const config = readJsonOrDefault(hooksFile, { version: 1, hooks: {} });
    if (config.version === undefined) config.version = 1;
    if (!config.hooks || typeof config.hooks !== 'object') config.hooks = {};
    if (!Array.isArray(config.hooks.beforeShellExecution)) config.hooks.beforeShellExecution = [];
    const command = `node ${guardPath}`;
    const alreadyRegistered = config.hooks.beforeShellExecution.some(
      (entry) => entry && entry.command === command,
    );
    if (!alreadyRegistered) {
      config.hooks.beforeShellExecution.push({ command, timeout: 5, failClosed: true });
      writeJson(hooksFile, config);
    }
    notes.push(`Registered git-guard in ${hooksFile}`);
  }

  const rulesSource = path.join(pluginRoot, 'rules', 'AGENTS.md');
  if (!isGlobal && fs.existsSync(rulesSource)) {
    const ruleFile = path.join(baseDir, 'rules', 'ngentiq.mdc');
    fs.mkdirSync(path.dirname(ruleFile), { recursive: true });
    fs.writeFileSync(
      ruleFile,
      [
        '---',
        'description: ngentiq runtime guide for Grok Build (Cursor)',
        'alwaysApply: true',
        '---',
        '',
        '<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->',
        '',
        `When running any \`nq-*\` skill from \`.cursor/skills/nq-*/SKILL.md\`, read and follow \`${rulesSource}\` for path, tool, and model mappings.`,
        '',
      ].join('\n'),
    );
    notes.push(`Wrote runtime rule to ${ruleFile}`);
  }
  return notes;
}

function parseArgs(argv) {
  const client = argv[0]?.toLowerCase();
  if (!client || client.startsWith('-')) {
    throw new Error(`Missing client name. Usage: ${USAGE}`);
  }
  let isGlobal = false;
  let projectDir = process.cwd();
  for (let i = 1; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--global') {
      isGlobal = true;
    } else if (arg === '--project') {
      const value = argv[i + 1];
      if (!value || value.startsWith('-')) throw new Error(`--project requires a directory. Usage: ${USAGE}`);
      projectDir = path.resolve(value);
      i += 1;
    } else {
      throw new Error(`Unknown argument ${arg}. Usage: ${USAGE}`);
    }
  }
  return { client, isGlobal, projectDir };
}

try {
  const { client, isGlobal, projectDir } = parseArgs(process.argv.slice(2));
  const pluginRoot = resolvePluginRoot();
  const homeDir = process.env.HOME || os.homedir();
  let notes;
  if (client === 'antigravity') {
    const scopeDir = isGlobal ? path.join(homeDir, '.gemini', 'config') : path.join(projectDir, '.agents');
    notes = installAntigravity(pluginRoot, scopeDir);
  } else if (client === 'codex') {
    notes = installCodex(pluginRoot, isGlobal, projectDir, homeDir);
  } else if (client === 'grok' || client === 'grok-build' || client === 'cursor') {
    notes = installCursor(pluginRoot, isGlobal, projectDir, homeDir);
  } else {
    throw new Error(`Unsupported client "${client}". Usage: ${USAGE}`);
  }
  for (const line of notes) console.log(line);
} catch (err) {
  console.error(`ERROR: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(2);
}
