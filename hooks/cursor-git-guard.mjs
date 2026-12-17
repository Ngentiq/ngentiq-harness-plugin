// Copyright (c) 2026 Ngentiq LLC. All rights reserved.

// Fail-closed Cursor (Grok Build) beforeShellExecution entry point for git-guard.
// Catches missing dist/ files and import errors so Cursor receives an explicit deny JSON
// on stdout with exit code 0 instead of failing open.
function emitDeny(reason) {
  process.stdout.write(
    `${JSON.stringify({ permission: 'deny', user_message: reason, agent_message: reason })}\n`,
  );
}

try {
  const { runCursorEntryPoint } = await import('../dist/hooks/git-guard.js');
  runCursorEntryPoint();
} catch (err) {
  const msg = err instanceof Error ? err.message : String(err);
  emitDeny(`[ngentiq] git-guard failed: ${msg}; the call is denied until the cause is fixed`);
}
