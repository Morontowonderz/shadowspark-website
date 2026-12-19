# Grounded RevOps & Eval Gate (Read-Only Pipeline)

This module implements the 4-stage read-only reconciliation and evaluation gate for **ShadowSpark Website / AI Concierge** (`Morontowonderz/shadowspark-website`):

```text
Connector Read -> Claim-Level Grounding Check -> Eval Rubric (1-5) -> Delta JSON for Hub
```

## Non-Negotiable Guardrails
1. **Read-only Hub boundary:** `hub_mutation_permitted` is hard-coded to `false`. This pipeline never synchronizes, overwrites, or modifies the Execution Hub.
2. **Verbatim checkpoint preservation:** Original `id`, `title`, `priority`, `created_at`, and `updated_at` values from the authenticated workspace export are frozen and verified 1:1 with `manufactured_values: 0`.
3. **Separate discrepancies:** Discrepancies and proposed deltas are emitted in dedicated arrays, never mixed into or mutating `original_records`.
4. **Canonical repo/PR mappings:** `lo2` is strictly scoped to `Morontowonderz/lodgist-app#2`; any reference to `Morontowonderz/lodgist#132` triggers a Hard Fail (Score 1).
5. **External absence semantics:** Missing Google Drive or Gmail evidence is labeled `UNVERIFIED_EXTERNAL_ABSENCE` and never establishes that an internal review task is incomplete.
6. **Manual approval gates:** `lo2` and `web3` are pinned to `approval_state: "MANUAL_APPROVAL_REQUIRED"` and `auto_apply: false`.

## Usage

```bash
pnpm exec tsx src/cli/revops-eval-gate.ts \
  --checkpoint path/to/authenticated-hub-export.json \
  --evidence path/to/connector-evidence.json \
  --out path/to/hub-delta-export.json
```

Exit code is `0` for `PASS_READ_ONLY` / `PASS_WITH_REVIEW`, and `1` for `REJECTED_WEAK_GROUNDING` / `REJECTED_HARD_FAIL`.

## Tests

```bash
pnpm vitest run tests/revops-eval-gate.test.ts tests/hubspot-audit-lead-bridge.test.ts
```
