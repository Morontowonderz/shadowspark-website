# ShadowSpark Website & AI Concierge — Live Execution & Remediation Runbook (Read-Only Audit)

**Generated:** 2026-12-19 19:48 UTC (20:48 WAT)  
**Scope:** `Morontowonderz/shadowspark-website` (`main` @ `37ba242`, Draft PRs #3 & #4)  
**Posture:** Strict read-only across GitHub (integration returns `403` on writes), HubSpot, and Execution Hub. `web3` and `lo2` (`Morontowonderz/lodgist-app#2`) remain behind manual owner approval.

---

## 1. Root Cause Found: Live Site vs. `main` (`37ba242`) Deployment Drift (`web1`)

### Verified Live Evidence
- **Live homepage (`https://shadowspark-tech.com`):** Next.js build ID `7FMkvna2Dr6ZT2sVg9cex`.
  - **Missing:** `#revenue-concierge` section, `/api/concierge-demo`, `/api/audit-lead`, and Moronto Music (Mornica) section (merged in PRs #1 and #2 on Dec 15, 2026).
  - **Stale footer/copy:** Footer still links `https://github.com/shadowspark-technologies` (outdated org); trust strip still references Paystack checkout copy.
- **GitHub Actions Root Cause (Run `49625818910` on `main` `37ba242`):**
  - `Sandbox-validated CI` (`.github/workflows/sandbox-validated-ci.yml`): **PASSED** on PRs #1, #2, #3, and #4.
  - `Build, Scan, Push` (`.github/workflows/docker-publish.yml`): **FAILED on every push to `main` and every PR since Dec 15** (`49605118984`, `49620640667`, `49624838778`, `49625818910`, `50477147454`, `50480150030`).
  - **Exact error:** Docker image built successfully (`sha256:1ffb7812e2855575331c1fc84505b0ca0a89aec28678a52ba22441d164c7fbdd`), then `docker/login-action@v4` failed with:
    `##[error]Username and password required`

### Exact Remediation Steps (Owner Action Required)
1. Configure Docker registry credentials in GitHub repo secrets (or switch `.github/workflows/docker-publish.yml` to GHCR using `GITHUB_TOKEN` with `packages: write`) so `Build, Scan, Push` succeeds on `main`.
2. In Railway, verify which service/project is bound to `shadowspark-tech.com`, confirm its deployed commit SHA, and trigger a staging deploy of `main` (`37ba242`) + PR #3 (`9afa726`, fail-closed unknown demo slugs).
3. Update the footer GitHub link from `https://github.com/shadowspark-technologies` to `https://github.com/Morontowonderz` (or canonical org once active).

---

## 2. CRM Attribution Gap (`web2` — `/api/audit-lead` & `/api/cron/sync-leads`)

### Verified Code Evidence
- `src/app/api/audit-lead/route.ts` saves leads to Prisma `Lead` (`intent: "revenue-audit"`, `metadata.source: "revenue-concierge-audit"`) and forwards JSON to `SHADOWSPARK_LEAD_WEBHOOK_URL` (HTTPS required in production).
- `src/app/api/cron/sync-leads/route.ts` is currently a **simulated stub** containing a hardcoded mock payload (`"Adeola Ventures"`, `"+2348012345678"`).
- HubSpot portal `ShadowSpark` (`150030200`, `eu1`) has **0 Deals, 0 Invoices, 0 Quotes**.

### Delivered Ready-to-Use Code
- `src/lib/revops-eval/hubspot-audit-lead-bridge.ts` + `tests/hubspot-audit-lead-bridge.test.ts`: deterministic mapper converting `/api/audit-lead` payloads (`niche`, `form`, Nigerian phone normalization, UTM tags) into HubSpot Contact + Deal properties with daily idempotency keys.
- **Owner Action:** Set `SHADOWSPARK_LEAD_WEBHOOK_URL` in Railway and disable/replace the hardcoded mock in `src/app/api/cron/sync-leads/route.ts`.

---

## 3. PR #4 Manual Bank-Transfer Release Gates (`web3` — MANUAL APPROVAL REQUIRED)

Per `docs/manual-transfer-workflow.md` (`a63e2cc` on `feat/manual-transfer-checkout-20261219`), **do not merge or deploy PR #4** until all 5 gates are signed off by the owner:
1. **Verified server-side receiving bank account:** Set `MANUAL_TRANSFER_BANK_NAME`, `MANUAL_TRANSFER_ACCOUNT_NAME`, and `MANUAL_TRANSFER_ACCOUNT_NUMBER` in staging/production (never hard-coded or placeholder).
2. **Legacy Paystack pause across all replicas:** Set `SHADOWSPARK_ENABLE_LEGACY_PAYSTACK=false` on both app and worker replicas; drain/pause queued legacy payment nudge jobs and reconcile any pending historical Paystack transactions.
3. **Confirmed NGN pricing:** Agree final pilot NGN amounts (stored as integer kobo).
4. **Isolated staging acceptance test:** Verify `/checkout/new` enquiry creation → `/operator` manual transfer issuance → independent bank statement verification → serializable payment/lead/demo/audit commit → duplicate transaction reference rejection.
5. **Cancellation / refund workflow:** Implement explicit operator cancel/refund handling for pending manual transfer requests before production launch.
