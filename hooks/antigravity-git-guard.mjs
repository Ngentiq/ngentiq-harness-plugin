// Copyright (c) 2026 Ngentiq LLC. All rights reserved.

// Fail-closed Antigravity PreToolUse entry point for git-guard.
// Catches missing dist/ files and import errors so Antigravity receives an explicit deny JSON
// on stdout with exit code 0 instead of failing open on a non-zero exit.
function emitDeny(reason) {
  process.stdout.write(`${JSON.stringify({ decision: 'deny', reason })}\n`);
}

try {
  const { runAntigravityEntryPoint } = await import('../dist/hooks/git-guard.js');
  runAntigravityEntryPoint();
} catch (err) {
  const msg = err instanceof Error ? err.message : String(err);
  emitDeny(`[ngentiq] git-guard failed: ${msg}; the call is denied until the cause is fixed`);
}
