# ShadowSpark Launch Environment Checklist

Before pushing live traffic to Railway, verify that the following Environment Variables are configured in the Railway service:

### Critical for Monetization & Automations
- [ ] `FIRECRAWL_API_KEY` - Required to trigger automated crawls upon successful Paystack checkout.
- [ ] `PAYSTACK_SECRET_KEY` / `PAYSTACK_WEBHOOK_SECRET` - Required to verify webhook signatures.
- [ ] `DATABASE_URL` - Production PostgreSQL connection string.

### Telemetry & Operator Visibility
- [ ] `SLACK_WEBHOOK_URL` - Required for instant operator notification of a new lead/payment.

### Intelligence & Assistant
- [ ] `GEMINI_API_KEY` (or `GOOGLE_GENERATIVE_AI_API_KEY`) - Required for the Assistant bubble's graceful degradation / fallback logic when vault context is missing.
- [ ] `VAULT_BUCKET` (Optional) - If you are using a non-default GCS bucket for markdown audits.

### Revenue Concierge demo (home page, optional)
- [ ] `GEMINI_API_KEY` (already listed above) - When set, `/api/concierge-demo` uses Gemini for free-text demo replies after the fixed guardrails. When missing or failing, it answers with scripted sample replies and never errors to the visitor.
- [ ] `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` - Turn on the shared rate limits (`concierge-demo` 12/min, `audit-lead` 5/min per IP). Without them the limits are skipped, so set them before Gemini demo replies go live to cap model cost.
- [ ] `SHADOWSPARK_LEAD_WEBHOOK_URL` (Optional, new) - HTTPS URL that also receives each Revenue Audit request from `/api/audit-lead`. Leads are saved to the `Lead` table (`intent = revenue-audit`) either way. If neither the database nor the webhook accepts the lead, the visitor is sent to the prefilled WhatsApp link.

Once these are set in the Railway service, the launch path is clear. Production builds with `output: "standalone"` and the image starts `node server.js`.
