// Copyright (c) 2026 Ngentiq LLC. All rights reserved.
import path from 'node:path';
import * as z from 'zod';
import { DEFAULT_CONFIG, readConfig } from './config.js';
import { isWithin, resolveRealPath } from './path-containment.js';
import { projectRoot } from './paths.js';
export const BUILD_ID_PATTERN = /^build-\d{8}-\d{6}-[a-z0-9]{4}$/;
export const STATE_FILE_EXTENSION = '.json';
const PHASES = ['discuss', 'plan', 'implement', 'verify', 'ship'];
const Phase = z.enum(PHASES);
const CurrentPhase = z.enum([...PHASES, 'shipped']);
const GateDecision = z.enum(['approve', 'redo', 'abort', 'accept-failure', 'abort-on-failure', 'auto']);
const CheckOutcome = z.enum(['pass', 'fail']);
const PhaseOutputs = z.strictObject({
    discuss: z.strictObject({ prd_path: z.string(), prd_id: z.string() }).optional(),
    plan: z
        .strictObject({ plan_path: z.string().optional(), tasks_dir: z.string().optional() })
        .optional(),
    implement: z
        .strictObject({
        branch: z.string().optional(),
        commits: z.array(z.string()).optional(),
        traceability_report: z.string().optional(),
    })
        .optional(),
    verify: z
        .strictObject({
        review_report: z.string().optional(),
        coverage_report: z.string().optional(),
        lint_report: z.string().optional(),
    })
        .optional(),
    ship: z
        .strictObject({ pr_body_path: z.string().optional(), pr_url: z.string().nullish() })
        .optional(),
});
export const BuildStateSchema = z.strictObject({
    schema_version: z.literal(1),
    build_id: z.string().regex(BUILD_ID_PATTERN, 'must match build-YYYYMMDD-HHMMSS-xxxx'),
    entry_mode: z.enum(['free_form', 'prd_id']),
    input: z.strictObject({ description: z.string().nullable(), prd_id: z.string().nullable() }),
    current_phase: CurrentPhase,
    completed_phases: z.array(Phase),
    phase_outputs: PhaseOutputs,
    gate_decisions: z.array(z.strictObject({
        phase: Phase,
        decision: GateDecision,
        at: z.string(),
        reason: z.string().optional(),
    })),
    verify_sub_status: z
        .strictObject({
        review: CheckOutcome.optional(),
        coverage: CheckOutcome.optional(),
        lint: CheckOutcome.optional(),
    })
        .optional(),
    pending_gate: Phase.nullish(),
    ship_disabled_reason: z.string().optional(),
    created_at: z.string(),
    last_updated: z.string(),
});
export function isBuildId(id) {
    return BUILD_ID_PATTERN.test(id);
}
export function stateDir() {
    const configured = readConfig().build_pipeline?.state_dir;
    const dir = typeof configured === 'string' && configured.trim() !== ''
        ? configured.trim()
        : DEFAULT_CONFIG.build_pipeline.state_dir;
    const root = projectRoot();
    const abs = path.resolve(root, dir);
    if (!isWithin(root, abs) || !isWithin(resolveRealPath(root), resolveRealPath(abs))) {
        throw new Error(`build_pipeline.state_dir ${dir} resolves outside the project`);
    }
    return abs;
}
export function stateFilePath(buildId) {
    if (!isBuildId(buildId)) {
        throw new Error(`build id "${buildId}" does not match build-YYYYMMDD-HHMMSS-xxxx`);
    }
    const dir = stateDir();
    const file = path.join(dir, buildId + STATE_FILE_EXTENSION);
    if (!isWithin(dir, file)) {
        throw new Error(`state file for "${buildId}" falls outside ${dir}`);
    }
    return file;
}
