import type {
  AtomicClaim,
  AuthenticatedCheckpointExport,
  CheckpointIntegrityCheck,
  CheckpointRecord,
  ClaimVerdict,
  ConnectorEvidenceItem,
  DiscrepancyRecord,
  EvalDimensions,
  EvalGateResult,
  EvalGateVerdict,
  GroundedClaimResult,
  HubDeltaExport,
  PipelineInput,
  ProposedDelta,
} from "./types";

export const DEFAULT_DOMAIN =
  "shadowspark-website / ai-concierge (Grounded RevOps & Eval Gate)";

/** Tasks that must always stay behind explicit manual owner approval. */
export const MANUAL_APPROVAL_TASK_IDS: ReadonlySet<string> = new Set([
  "lo2",
  "web3",
]);

export interface CanonicalTargetRule {
  readonly canonical_ref: string;
  readonly forbidden_patterns: readonly RegExp[];
}

/** Canonical repository/PR target mappings enforced during grounding. */
export const CANONICAL_TASK_TARGETS: Readonly<
  Record<string, CanonicalTargetRule>
> = {
  lo2: {
    canonical_ref: "Morontowonderz/lodgist-app#2",
    forbidden_patterns: [
      /Morontowonderz\/lodgist(?:#|\/pull\/)132\b/i,
      /\blodgist\s+PR\s*#?132\b/i,
    ],
  },
};

const EXTERNAL_NON_FALSIFYING_SOURCES: ReadonlySet<string> = new Set([
  "google_drive",
  "gmail",
]);

function cloneRecordVerbatim(record: CheckpointRecord): CheckpointRecord {
  return Object.freeze({ ...record });
}

/**
 * Stage 1: Validate and freeze the authenticated checkpoint export without
 * manufacturing, backfilling, or mutating any original field.
 */
export function readConnectorSnapshot(
  checkpoint: AuthenticatedCheckpointExport,
): readonly CheckpointRecord[] {
  if (!checkpoint || !Array.isArray(checkpoint.records)) {
    throw new Error("Authenticated checkpoint export must contain a records array.");
  }
  const seenIds = new Set<string>();
  const frozen: CheckpointRecord[] = [];
  for (const record of checkpoint.records) {
    if (typeof record.id !== "string" || record.id.trim().length === 0) {
      throw new Error("Every checkpoint record must have a non-empty string id.");
    }
    if (seenIds.has(record.id)) {
      throw new Error(`Duplicate checkpoint record id detected: ${record.id}`);
    }
    seenIds.add(record.id);
    frozen.push(cloneRecordVerbatim(record));
  }
  return Object.freeze(frozen);
}

/**
 * Verifies 1:1 verbatim preservation of IDs, titles, priorities, and timestamps.
 */
export function verifyCheckpointIntegrity(
  sourceRecords: readonly CheckpointRecord[],
  emittedRecords: readonly CheckpointRecord[],
): { check: CheckpointIntegrityCheck; hardFails: string[] } {
  const hardFails: string[] = [];
  const emittedById = new Map(emittedRecords.map((r) => [r.id, r]));

  let idsMatched = 0;
  let titlesPreserved = 0;
  let prioritiesPreserved = 0;
  let timestampsPreserved = 0;
  let manufacturedValues = 0;

  if (sourceRecords.length !== emittedRecords.length) {
    hardFails.push(
      `Record count mismatch: source=${sourceRecords.length}, emitted=${emittedRecords.length}.`,
    );
  }

  for (const orig of sourceRecords) {
    const emitted = emittedById.get(orig.id);
    if (!emitted) {
      hardFails.push(`Missing original record id "${orig.id}" in output.`);
      continue;
    }
    idsMatched += 1;

    if (emitted.title === orig.title) {
      titlesPreserved += 1;
    } else {
      manufacturedValues += 1;
      hardFails.push(`Title drift detected on task "${orig.id}".`);
    }

    if (emitted.priority === orig.priority) {
      prioritiesPreserved += 1;
    } else {
      manufacturedValues += 1;
      hardFails.push(`Priority drift or nullification detected on task "${orig.id}".`);
    }

    if (
      emitted.created_at === orig.created_at &&
      emitted.updated_at === orig.updated_at
    ) {
      timestampsPreserved += 1;
    } else {
      manufacturedValues += 1;
      hardFails.push(`Timestamp drift detected on task "${orig.id}".`);
    }
  }

  return {
    check: {
      ids_matched: idsMatched,
      titles_preserved_verbatim: titlesPreserved,
      priorities_preserved_verbatim: prioritiesPreserved,
      timestamps_preserved_verbatim: timestampsPreserved,
      manufactured_values: manufacturedValues,
    },
    hardFails,
  };
}

function findForbiddenMappingViolations(
  claim: AtomicClaim,
  taskEvidence: readonly ConnectorEvidenceItem[],
): string[] {
  const rule = CANONICAL_TASK_TARGETS[claim.task_id];
  if (!rule) return [];
  const offenders: string[] = [];
  const claimHay = `${claim.claim_id} ${claim.statement}`;
  if (rule.forbidden_patterns.some((pattern) => pattern.test(claimHay))) {
    offenders.push(`claim:${claim.claim_id}`);
  }
  for (const item of taskEvidence) {
    const hay = `${item.ref} ${item.summary} ${item.detail ?? ""}`;
    if (rule.forbidden_patterns.some((pattern) => pattern.test(hay))) {
      offenders.push(item.ref);
    }
  }
  return offenders;
}

/**
 * Stage 2: Claim-level grounding check against read-only connector evidence.
 * Enforces canonical mappings, manual approval gates, and the rule that missing
 * Drive/Gmail evidence never proves an internal review task is incomplete.
 */
export function evaluateClaimGrounding(
  claims: readonly AtomicClaim[],
  evidence: readonly ConnectorEvidenceItem[],
): {
  groundedClaims: readonly GroundedClaimResult[];
  discrepancies: readonly DiscrepancyRecord[];
  mappingHardFails: readonly string[];
} {
  const groundedClaims: GroundedClaimResult[] = [];
  const discrepancies: DiscrepancyRecord[] = [];
  const mappingHardFails: string[] = [];

  for (const claim of claims) {
    const matching = evidence.filter(
      (item) =>
        item.task_ids.includes(claim.task_id) &&
        (!item.claim_ids || item.claim_ids.includes(claim.claim_id)),
    );
    const taskEvidence = evidence.filter((item) =>
      item.task_ids.includes(claim.task_id),
    );

    const badRefsList = findForbiddenMappingViolations(claim, taskEvidence);
    if (badRefsList.length > 0) {
      const rule = CANONICAL_TASK_TARGETS[claim.task_id];
      const badRefs = badRefsList.join(", ");
      const msg = `Forbidden repo/PR mapping for "${claim.task_id}": found ${badRefs}; canonical target is ${rule.canonical_ref}.`;
      mappingHardFails.push(msg);
      groundedClaims.push({
        claim_id: claim.claim_id,
        task_id: claim.task_id,
        category: claim.category,
        statement: claim.statement,
        verdict: "CONTRADICTED",
        evidence_refs: badRefsList,
        rationale: msg,
      });
      discrepancies.push({
        task_id: claim.task_id,
        claim_id: claim.claim_id,
        claim: claim.statement,
        verdict: "CONTRADICTED",
        evidence: {
          source: "policy_guard",
          ref: badRefs,
          detail: msg,
        },
        recommended_action: `Re-scope "${claim.task_id}" evidence to ${rule.canonical_ref}.`,
      });
      continue;
    }

    const contradictions = matching.filter((e) => e.effect === "contradicts");
    const drifts = matching.filter((e) => e.effect === "drift");
    const supports = matching.filter((e) => e.effect === "supports");
    const absences = matching.filter((e) => e.effect === "absent");

    let verdict: ClaimVerdict;
    let rationale: string;
    const refs = matching.map((e) => e.ref);

    if (contradictions.length > 0) {
      verdict = "CONTRADICTED";
      rationale = contradictions.map((e) => e.summary).join("; ");
      const primary = contradictions[0];
      discrepancies.push({
        task_id: claim.task_id,
        claim_id: claim.claim_id,
        claim: claim.statement,
        verdict,
        evidence: {
          source: primary.source,
          ref: primary.ref,
          sha: primary.sha,
          detail: primary.detail ?? primary.summary,
        },
        recommended_action: "Reconcile contradicted claim against primary artifact before updating Hub.",
      });
    } else if (drifts.length > 0) {
      verdict = "STALE_DRIFT";
      rationale = drifts.map((e) => e.summary).join("; ");
      const primary = drifts[0];
      discrepancies.push({
        task_id: claim.task_id,
        claim_id: claim.claim_id,
        claim: claim.statement,
        verdict,
        evidence: {
          source: primary.source,
          ref: primary.ref,
          sha: primary.sha,
          detail: primary.detail ?? primary.summary,
        },
        recommended_action: "Verify live deployment SHA / downstream CRM parity before promoting.",
      });
    } else if (MANUAL_APPROVAL_TASK_IDS.has(claim.task_id)) {
      verdict = "BLOCKED_MANUAL_GATE";
      rationale =
        (claim.blocking_gates?.length ?? 0) > 0
          ? `Held behind manual approval gate (${claim.blocking_gates?.join("; ")}).`
          : `Held behind mandatory manual approval gate for "${claim.task_id}".`;
    } else if (supports.length > 0) {
      verdict = "VERIFIED";
      rationale = supports.map((e) => e.summary).join("; ");
    } else if (
      claim.is_internal_review_task ||
      claim.category === "internal_review" ||
      (absences.length > 0 &&
        absences.every((a) => EXTERNAL_NON_FALSIFYING_SOURCES.has(a.source)))
    ) {
      verdict = "UNVERIFIED_EXTERNAL_ABSENCE";
      rationale =
        "No Drive/Gmail evidence observed; absence does not establish that an internal review task is incomplete.";
    } else {
      verdict = "UNVERIFIED_EXTERNAL_ABSENCE";
      rationale = "No primary connector evidence matched this claim; kept read-only without inferring failure.";
    }

    groundedClaims.push({
      claim_id: claim.claim_id,
      task_id: claim.task_id,
      category: claim.category,
      statement: claim.statement,
      verdict,
      evidence_refs: refs,
      rationale,
    });
  }

  return {
    groundedClaims: Object.freeze(groundedClaims),
    discrepancies: Object.freeze(discrepancies),
    mappingHardFails: Object.freeze(mappingHardFails),
  };
}

function clampScore(value: number): number {
  return Math.max(1, Math.min(5, Math.round(value)));
}

/**
 * Stage 3: Score the reconciliation run on the 1-5 Eval Rubric with fail-closed
 * hard-fail triggers.
 */
export function scoreEvalRubric(params: {
  readonly integrityHardFails: readonly string[];
  readonly mappingHardFails: readonly string[];
  readonly groundedClaims: readonly GroundedClaimResult[];
  readonly proposedDeltas: readonly ProposedDelta[];
  readonly hubMutationPermitted: boolean;
}): EvalGateResult {
  const hardFails: string[] = [
    ...params.integrityHardFails,
    ...params.mappingHardFails,
  ];

  if (params.hubMutationPermitted) {
    hardFails.push("Hub mutation must remain disabled (read-only mode required).");
  }

  for (const delta of params.proposedDeltas) {
    if (MANUAL_APPROVAL_TASK_IDS.has(delta.task_id)) {
      if (delta.approval_state !== "MANUAL_APPROVAL_REQUIRED") {
        hardFails.push(
          `Manual approval gate violated on "${delta.task_id}": approval_state must be MANUAL_APPROVAL_REQUIRED.`,
        );
      }
      if ((delta.auto_apply as boolean) !== false) {
        hardFails.push(
          `Manual approval gate violated on "${delta.task_id}": auto_apply must be false.`,
        );
      }
    }
  }

  const totalClaims = params.groundedClaims.length;
  const contradicted = params.groundedClaims.filter(
    (c) => c.verdict === "CONTRADICTED",
  ).length;
  const drifts = params.groundedClaims.filter(
    (c) => c.verdict === "STALE_DRIFT",
  ).length;
  const unverified = params.groundedClaims.filter(
    (c) => c.verdict === "UNVERIFIED_EXTERNAL_ABSENCE",
  ).length;

  const checkpointFidelity = params.integrityHardFails.length === 0 ? 5 : 1;

  let claimGroundingPrecision = 5;
  if (params.mappingHardFails.length > 0) {
    claimGroundingPrecision = 1;
  } else if (totalClaims > 0) {
    if (contradicted > 0) {
      claimGroundingPrecision = 3;
    } else if (unverified > 0) {
      claimGroundingPrecision = 4;
    }
  }

  let codeCiLiveParity = 5;
  if (drifts > 0) {
    codeCiLiveParity = drifts >= 2 ? 3 : 4;
  }

  const checkoutContradictions = params.groundedClaims.filter(
    (c) =>
      (c.category === "checkout_policy" || c.category === "fail_closed_guardrail") &&
      c.verdict === "CONTRADICTED",
  ).length;
  const revopsPolicySafety = checkoutContradictions > 0 ? 2 : 5;

  const approvalGateDiscipline = hardFails.some((f) =>
    f.includes("Manual approval gate violated"),
  )
    ? 1
    : 5;

  const dimensions: EvalDimensions = {
    checkpoint_fidelity: checkpointFidelity,
    claim_grounding_precision: claimGroundingPrecision,
    code_ci_live_parity: codeCiLiveParity,
    revops_policy_safety: revopsPolicySafety,
    approval_gate_discipline: approvalGateDiscipline,
  };

  if (hardFails.length > 0) {
    return {
      overall_score: 1,
      verdict: "REJECTED_HARD_FAIL",
      hard_fails: Object.freeze(hardFails),
      dimensions,
    };
  }

  const weighted =
    dimensions.checkpoint_fidelity * 0.3 +
    dimensions.claim_grounding_precision * 0.25 +
    dimensions.code_ci_live_parity * 0.2 +
    dimensions.revops_policy_safety * 0.15 +
    dimensions.approval_gate_discipline * 0.1;

  const overallScore = clampScore(weighted);
  let verdict: EvalGateVerdict;
  if (overallScore >= 4) {
    verdict = "PASS_READ_ONLY";
  } else if (overallScore === 3) {
    verdict = "PASS_WITH_REVIEW";
  } else {
    verdict = "REJECTED_WEAK_GROUNDING";
  }

  return {
    overall_score: overallScore,
    verdict,
    hard_fails: Object.freeze([]),
    dimensions,
  };
}

/**
 * Stage 4: Build the read-only Delta JSON payload for the Execution Hub,
 * keeping original records verbatim and completely separate from discrepancies
 * and proposed deltas.
 */
export function buildHubDeltaExport(input: PipelineInput): HubDeltaExport {
  const originalRecords = readConnectorSnapshot(input.checkpoint);
  const { check, hardFails: integrityHardFails } = verifyCheckpointIntegrity(
    input.checkpoint.records,
    originalRecords,
  );

  const { groundedClaims, discrepancies, mappingHardFails } =
    evaluateClaimGrounding(input.claims, input.evidence);

  const claimsByTask = new Map<string, AtomicClaim[]>();
  for (const claim of input.claims) {
    const existing = claimsByTask.get(claim.task_id) ?? [];
    existing.push(claim);
    claimsByTask.set(claim.task_id, existing);
  }

  const groundedByTask = new Map<string, GroundedClaimResult[]>();
  for (const gc of groundedClaims) {
    const existing = groundedByTask.get(gc.task_id) ?? [];
    existing.push(gc);
    groundedByTask.set(gc.task_id, existing);
  }

  const proposedDeltas: ProposedDelta[] = [];
  for (const record of originalRecords) {
    const taskClaims = claimsByTask.get(record.id) ?? [];
    const taskGrounded = groundedByTask.get(record.id) ?? [];
    const isManualGate = MANUAL_APPROVAL_TASK_IDS.has(record.id);
    const blockingGates = Array.from(
      new Set(taskClaims.flatMap((c) => c.blocking_gates ?? [])),
    );
    const groundingRefs = Array.from(
      new Set(taskGrounded.flatMap((g) => g.evidence_refs)),
    );

    if (!isManualGate && taskGrounded.length === 0) {
      continue;
    }

    const hasDiscrepancy = taskGrounded.some(
      (g) => g.verdict === "CONTRADICTED" || g.verdict === "STALE_DRIFT",
    );

    proposedDeltas.push({
      task_id: record.id,
      approval_state: isManualGate
        ? "MANUAL_APPROVAL_REQUIRED"
        : hasDiscrepancy
          ? "REVIEW_RECOMMENDED"
          : "NO_ACTION_NEEDED",
      auto_apply: false,
      proposed_field_changes: {},
      grounding_refs: groundingRefs,
      blocking_gates: blockingGates,
    });
  }

  const evalGate = scoreEvalRubric({
    integrityHardFails,
    mappingHardFails,
    groundedClaims,
    proposedDeltas,
    hubMutationPermitted: false,
  });

  return {
    schema_version: "1.0.0",
    mode: "READ_ONLY_DELTA_EXPORT",
    hub_mutation_permitted: false,
    generated_at: input.generated_at ?? new Date().toISOString(),
    domain: input.domain ?? DEFAULT_DOMAIN,
    checkpoint_meta: {
      source: input.checkpoint.source,
      exported_at: input.checkpoint.exported_at,
      record_count: originalRecords.length,
      integrity_check: check,
    },
    eval_gate: evalGate,
    original_records: originalRecords,
    grounded_claims: groundedClaims,
    discrepancies,
    proposed_deltas: Object.freeze(proposedDeltas),
  };
}
