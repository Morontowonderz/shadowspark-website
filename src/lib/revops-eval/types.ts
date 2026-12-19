export type ConnectorSource =
  | "github"
  | "hubspot"
  | "google_drive"
  | "gmail"
  | "google_calendar"
  | "canva"
  | "live_probe";

export type ClaimCategory =
  | "code_merge"
  | "fail_closed_guardrail"
  | "checkout_policy"
  | "live_state_parity"
  | "crm_attribution"
  | "internal_review";

export type ClaimVerdict =
  | "VERIFIED"
  | "CONTRADICTED"
  | "STALE_DRIFT"
  | "UNVERIFIED_EXTERNAL_ABSENCE"
  | "BLOCKED_MANUAL_GATE";

export type ApprovalState =
  | "MANUAL_APPROVAL_REQUIRED"
  | "REVIEW_RECOMMENDED"
  | "NO_ACTION_NEEDED";

export type EvalGateVerdict =
  | "PASS_READ_ONLY"
  | "PASS_WITH_REVIEW"
  | "REJECTED_WEAK_GROUNDING"
  | "REJECTED_HARD_FAIL";

export interface CheckpointRecord {
  readonly id: string;
  readonly title: string;
  readonly priority: string | number | null;
  readonly status: string;
  readonly created_at: string;
  readonly updated_at: string;
  readonly [key: string]: unknown;
}

export interface AuthenticatedCheckpointExport {
  readonly source: string;
  readonly exported_at: string;
  readonly records: readonly CheckpointRecord[];
}

export interface ConnectorEvidenceItem {
  readonly source: ConnectorSource;
  readonly ref: string;
  readonly sha?: string;
  readonly observed_at: string;
  readonly summary: string;
  readonly task_ids: readonly string[];
  readonly claim_ids?: readonly string[];
  readonly effect: "supports" | "contradicts" | "drift" | "absent";
  readonly detail?: string;
}

export interface AtomicClaim {
  readonly claim_id: string;
  readonly task_id: string;
  readonly category: ClaimCategory;
  readonly statement: string;
  readonly is_internal_review_task?: boolean;
  readonly blocking_gates?: readonly string[];
}

export interface GroundedClaimResult {
  readonly claim_id: string;
  readonly task_id: string;
  readonly category: ClaimCategory;
  readonly statement: string;
  readonly verdict: ClaimVerdict;
  readonly evidence_refs: readonly string[];
  readonly rationale: string;
}

export interface DiscrepancyRecord {
  readonly task_id: string;
  readonly claim_id?: string;
  readonly claim: string;
  readonly verdict: ClaimVerdict;
  readonly evidence: {
    readonly source: ConnectorSource | "policy_guard";
    readonly ref: string;
    readonly sha?: string;
    readonly detail: string;
  };
  readonly recommended_action: string;
}

export interface ProposedDelta {
  readonly task_id: string;
  readonly approval_state: ApprovalState;
  readonly auto_apply: false;
  readonly proposed_field_changes: Readonly<Record<string, unknown>>;
  readonly grounding_refs: readonly string[];
  readonly blocking_gates: readonly string[];
}

export interface CheckpointIntegrityCheck {
  readonly ids_matched: number;
  readonly titles_preserved_verbatim: number;
  readonly priorities_preserved_verbatim: number;
  readonly timestamps_preserved_verbatim: number;
  readonly manufactured_values: number;
}

export interface EvalDimensions {
  readonly checkpoint_fidelity: number;
  readonly claim_grounding_precision: number;
  readonly code_ci_live_parity: number;
  readonly revops_policy_safety: number;
  readonly approval_gate_discipline: number;
}

export interface EvalGateResult {
  readonly overall_score: number;
  readonly verdict: EvalGateVerdict;
  readonly hard_fails: readonly string[];
  readonly dimensions: EvalDimensions;
}

export interface HubDeltaExport {
  readonly schema_version: "1.0.0";
  readonly mode: "READ_ONLY_DELTA_EXPORT";
  readonly hub_mutation_permitted: false;
  readonly generated_at: string;
  readonly domain: string;
  readonly checkpoint_meta: {
    readonly source: string;
    readonly exported_at: string;
    readonly record_count: number;
    readonly integrity_check: CheckpointIntegrityCheck;
  };
  readonly eval_gate: EvalGateResult;
  readonly original_records: readonly CheckpointRecord[];
  readonly grounded_claims: readonly GroundedClaimResult[];
  readonly discrepancies: readonly DiscrepancyRecord[];
  readonly proposed_deltas: readonly ProposedDelta[];
}

export interface PipelineInput {
  readonly checkpoint: AuthenticatedCheckpointExport;
  readonly claims: readonly AtomicClaim[];
  readonly evidence: readonly ConnectorEvidenceItem[];
  readonly generated_at?: string;
  readonly domain?: string;
}
