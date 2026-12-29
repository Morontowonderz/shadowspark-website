# ShadowSpark sales knowledge

This repository is public. Keep client details, credentials, bank instructions and private commercial terms out of it.

Edit **sales.json** to change the assistant. It contains 50 responses with two question phrasings each. The source field is a related public page. Discovery suggestions are proposed workflows, not contractual promises. Review these drafts with the business owner before release.

The public assistant checks normalized exact matches first. Selected commercial keywords trigger a handoff when the question has no exact match. Other questions use the existing retrieval path. Customer-specific requests with a slug bypass this sales layer.

The company and product folders are readable review snapshots. Keep them aligned when editing the JSON. The industry guides, objections and qualification notes are sample discussions for review. They are not loaded into the assistant. Firecrawl continues to update data/rag/public.json independently.

Run pnpm exec vitest run tests/sales-knowledge.test.ts tests/public-rag.test.ts tests/assistant-route.test.ts before merging. The prompt checks test routing. They do not independently validate every business claim or cover arbitrary paraphrases.

The homepage uses three curated questions in the revenue concierge section. Each opens the existing audit request form with its own topic. The Tawk widget remains independent and does not consume these answers. Test both saved and fallback responses without sending a message. The public assistant directs commercial paraphrases to discovery or human review. Its model prompt cannot guarantee behavior for arbitrary input.
