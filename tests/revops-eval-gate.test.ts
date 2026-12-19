import { describe, expect, it } from "vitest";

import {
  buildHubDeltaExport,
  evaluateClaimGrounding,
  scoreEvalRubric,
  verifyCheckpointIntegrity,
} from "@/lib/revops-eval/pipeline";
import type {
  AtomicClaim,
  AuthenticatedCheckpointExport,
  CheckpointRecord,
  ConnectorEvidenceItem,
} from "@/lib/revops-eval/types";

function makeCheckpoint(count = 24): AuthenticatedCheckpointExport {
  const records: CheckpointRecord[] = Array.from({ length: count }, (_, idx) => {
    const id = idx === 0 ? "web3" : idx === 1 ? "lo2" : `task_${idx + 1}`;
    return {
      id,
      title: `Original Checkpoint Title #${idx + 1}`,
      priority: idx % 3 === 0 ? "P1" : idx % 3 === 1 ? "P2" : "P3",
      status: "in_progress",
      created_at: `2026-12-0${(idx % 9) + 1}T09:00:00Z`,
      updated_at: `2026-12-1${(idx % 9) + 1}T12:00:00Z`,
    };
  });
  return {
    source: "authenticated_workspace_export",
    exported_at: "2026-12-19T19:40:00Z",
    records,
  };
}

describe("Grounded RevOps & Eval Gate pipeline (read-only)", () => {
  it("preserves all 24 original IDs, titles, priorities, and timestamps verbatim with hub mutation disabled", () => {
    const checkpoint = makeCheckpoint(24);
    const claims: AtomicClaim[] = [
      {
        claim_id: "c_web1",
        task_id: "task_3",
        category: "code_merge",
        statement: "5-niche Revenue Concierge demo merged to main",
      },
      {
        claim_id: "c_web3",
        task_id: "web3",
        category: "checkout_policy",
        statement: "Manual bank transfer checkout PR #4 remains draft behind release gates",
        blocking_gates: [
          "Owner verification of server-side receiving bank account",
          "Confirmed NGN pricing",
        ],
      },
      {
        claim_id: "c_lo2",
        task_id: "lo2",
        category: "code_merge",
        statement: "Lodgist app PR #2 tracked on Morontowonderz/lodgist-app",
        blocking_gates: ["Owner manual approval"],
      },
    ];
    const evidence: ConnectorEvidenceItem[] = [
      {
        source: "github",
        ref: "Morontowonderz/shadowspark-website#2",
        sha: "37ba242e30301b06f0e75bf6e3265399e34a6146",
        observed_at: "2026-12-19T19:32:00Z",
        summary: "PR #1 and PR #2 merged to main.",
        task_ids: ["task_3"],
        claim_ids: ["c_web1"],
        effect: "supports",
      },
      {
        source: "github",
        ref: "Morontowonderz/shadowspark-website#4",
        sha: "a63e2ccab24e513aec1aba409cc2820823ef1f30",
        observed_at: "2026-12-19T19:32:00Z",
        summary: "Draft PR #4 implements manual bank transfer enquiry and /operator reconciliation.",
        task_ids: ["web3"],
        claim_ids: ["c_web3"],
        effect: "supports",
      },
      {
        source: "github",
        ref: "Morontowonderz/lodgist-app#2",
        observed_at: "2026-12-19T19:32:00Z",
        summary: "Canonical lo2 PR reference on lodgist-app.",
        task_ids: ["lo2"],
        claim_ids: ["c_lo2"],
        effect: "supports",
      },
    ];

    const output = buildHubDeltaExport({
      checkpoint,
      claims,
      evidence,
      generated_at: "2026-12-19T19:45:00Z",
    });

    expect(output.mode).toBe("READ_ONLY_DELTA_EXPORT");
    expect(output.hub_mutation_permitted).toBe(false);
    expect(output.checkpoint_meta.record_count).toBe(24);
    expect(output.checkpoint_meta.integrity_check).toEqual({
      ids_matched: 24,
      titles_preserved_verbatim: 24,
      priorities_preserved_verbatim: 24,
      timestamps_preserved_verbatim: 24,
      manufactured_values: 0,
    });
    expect(output.original_records).toEqual(checkpoint.records);
    expect(output.discrepancies).toHaveLength(0);
    expect(output.eval_gate.overall_score).toBe(5);
    expect(output.eval_gate.verdict).toBe("PASS_READ_ONLY");
    expect(output.eval_gate.hard_fails).toHaveLength(0);

    const web3Delta = output.proposed_deltas.find((d) => d.task_id === "web3");
    const lo2Delta = output.proposed_deltas.find((d) => d.task_id === "lo2");
    expect(web3Delta?.approval_state).toBe("MANUAL_APPROVAL_REQUIRED");
    expect(web3Delta?.auto_apply).toBe(false);
    expect(lo2Delta?.approval_state).toBe("MANUAL_APPROVAL_REQUIRED");
    expect(lo2Delta?.auto_apply).toBe(false);
  });

  it("hard-fails when lo2 is mapped to Morontowonderz/lodgist PR #132 instead of lodgist-app PR #2", () => {
    const checkpoint = makeCheckpoint(3);
    const claims: AtomicClaim[] = [
      {
        claim_id: "c_lo2_bad",
        task_id: "lo2",
        category: "code_merge",
        statement: "lo2 status check",
      },
    ];
    const evidence: ConnectorEvidenceItem[] = [
      {
        source: "github",
        ref: "Morontowonderz/lodgist#132",
        observed_at: "2026-12-19T19:32:00Z",
        summary: "Incorrectly pointed to Morontowonderz/lodgist PR #132",
        task_ids: ["lo2"],
        claim_ids: ["c_lo2_bad"],
        effect: "supports",
      },
    ];

    const output = buildHubDeltaExport({ checkpoint, claims, evidence });

    expect(output.eval_gate.overall_score).toBe(1);
    expect(output.eval_gate.verdict).toBe("REJECTED_HARD_FAIL");
    expect(output.eval_gate.hard_fails.some((f) => f.includes("lodgist-app#2"))).toBe(true);
    expect(output.discrepancies).toHaveLength(1);
    expect(output.discrepancies[0].task_id).toBe("lo2");
    expect(output.discrepancies[0].verdict).toBe("CONTRADICTED");
  });

  it("hard-fails when lo2 claim text itself references forbidden lodgist#132 even with canonical evidence", () => {
    const checkpoint = makeCheckpoint(2);
    const claims: AtomicClaim[] = [
      {
        claim_id: "c_lo2_bad_text",
        task_id: "lo2",
        category: "code_merge",
        statement: "lo2 tracks Morontowonderz/lodgist#132",
      },
    ];
    const evidence: ConnectorEvidenceItem[] = [
      {
        source: "github",
        ref: "Morontowonderz/lodgist-app#2",
        observed_at: "2026-12-19T19:32:00Z",
        summary: "Canonical lo2 PR reference on lodgist-app.",
        task_ids: ["lo2"],
        claim_ids: ["c_lo2_bad_text"],
        effect: "supports",
      },
    ];

    const output = buildHubDeltaExport({ checkpoint, claims, evidence });

    expect(output.eval_gate.verdict).toBe("REJECTED_HARD_FAIL");
    expect(output.eval_gate.hard_fails.some((f) => f.includes("lodgist-app#2"))).toBe(true);
    expect(output.discrepancies[0].verdict).toBe("CONTRADICTED");
    expect(output.discrepancies[0].evidence.ref).toBe("claim:c_lo2_bad_text");
  });

  it("blocks manual-gate claims even when no explicit blocking_gates are supplied", () => {
    const claims: AtomicClaim[] = [
      {
        claim_id: "c_web3_no_gates",
        task_id: "web3",
        category: "checkout_policy",
        statement: "Manual transfer checkout is complete",
      },
    ];
    const evidence: ConnectorEvidenceItem[] = [
      {
        source: "github",
        ref: "Morontowonderz/shadowspark-website#4",
        observed_at: "2026-12-19T19:32:00Z",
        summary: "Draft PR #4 remains open.",
        task_ids: ["web3"],
        claim_ids: ["c_web3_no_gates"],
        effect: "supports",
      },
    ];

    const { groundedClaims } = evaluateClaimGrounding(claims, evidence);
    expect(groundedClaims[0].verdict).toBe("BLOCKED_MANUAL_GATE");
  });

  it("does not treat missing Drive or Gmail evidence as proof that internal review tasks are incomplete", () => {
    const claims: AtomicClaim[] = [
      {
        claim_id: "c_review",
        task_id: "task_5",
        category: "internal_review",
        statement: "Internal architecture review completed",
        is_internal_review_task: true,
      },
    ];
    const evidence: ConnectorEvidenceItem[] = [
      {
        source: "google_drive",
        ref: "drive:search:internal_review",
        observed_at: "2026-12-19T19:32:00Z",
        summary: "No matching Drive document found.",
        task_ids: ["task_5"],
        claim_ids: ["c_review"],
        effect: "absent",
      },
      {
        source: "gmail",
        ref: "gmail:search:internal_review",
        observed_at: "2026-12-19T19:32:00Z",
        summary: "No matching Gmail thread found.",
        task_ids: ["task_5"],
        claim_ids: ["c_review"],
        effect: "absent",
      },
    ];

    const { groundedClaims, discrepancies } = evaluateClaimGrounding(claims, evidence);

    expect(groundedClaims[0].verdict).toBe("UNVERIFIED_EXTERNAL_ABSENCE");
    expect(discrepancies).toHaveLength(0);
  });

  it("keeps live-vs-main discrepancies separated from verbatim original records", () => {
    const checkpoint = makeCheckpoint(4);
    const claims: AtomicClaim[] = [
      {
        claim_id: "c_live",
        task_id: "task_3",
        category: "live_state_parity",
        statement: "Concierge and audit-lead routes live on shadowspark-tech.com",
      },
    ];
    const evidence: ConnectorEvidenceItem[] = [
      {
        source: "live_probe",
        ref: "Morontowonderz/shadowspark-website#3",
        sha: "37ba242e30301b06f0e75bf6e3265399e34a6146",
        observed_at: "2026-12-19T19:32:00Z",
        summary: "Live host returned 404 on Concierge/audit-lead routes; deployed Railway SHA unconfirmed.",
        task_ids: ["task_3"],
        claim_ids: ["c_live"],
        effect: "drift",
      },
    ];

    const output = buildHubDeltaExport({ checkpoint, claims, evidence });

    expect(output.original_records[2].title).toBe("Original Checkpoint Title #3");
    expect(output.discrepancies).toHaveLength(1);
    expect(output.discrepancies[0].verdict).toBe("STALE_DRIFT");
    expect(output.eval_gate.dimensions.code_ci_live_parity).toBe(4);
    expect(output.eval_gate.verdict).toBe("PASS_READ_ONLY");
  });

  it("hard-fails checkpoint integrity when titles drift or priorities are nulled out", () => {
    const checkpoint = makeCheckpoint(2);
    const mutated: CheckpointRecord[] = [
      { ...checkpoint.records[0], title: "Manufactured Title", priority: null },
      { ...checkpoint.records[1] },
    ];

    const { check, hardFails } = verifyCheckpointIntegrity(checkpoint.records, mutated);

    expect(check.titles_preserved_verbatim).toBe(1);
    expect(check.priorities_preserved_verbatim).toBe(1);
    expect(check.manufactured_values).toBe(2);
    expect(hardFails.length).toBeGreaterThanOrEqual(2);

    const gate = scoreEvalRubric({
      integrityHardFails: hardFails,
      mappingHardFails: [],
      groundedClaims: [],
      proposedDeltas: [],
      hubMutationPermitted: false,
    });
    expect(gate.overall_score).toBe(1);
    expect(gate.verdict).toBe("REJECTED_HARD_FAIL");
  });
});
