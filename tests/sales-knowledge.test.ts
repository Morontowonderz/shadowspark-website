import { expect, it } from "vitest";
import entries from "../knowledge/sales.json";
import { normalizeQuestion, salesAnswer } from "@/lib/rag/sales";
import { POST } from "@/app/api/assistant/route";

const cases = entries.flatMap(e => [e.question,e.alternate].map(q => ({q,e})));
it("has 100 unique prompts", () => {
  expect(new Set(cases.map(c => normalizeQuestion(c.q))).size).toBe(100);
});
it.each(cases)("routes $q", async ({q,e}) => {
  const response = await POST(new Request("https://shadowspark-tech.com/api/assistant",{
    method:"POST",body:JSON.stringify({messages:[{role:"user",content:q}]})
  }));
  expect(await response.text()).toBe(e.answer+"\n\n"+e.source);
});
it.each(["Please explain refunds", "Can I get my money back?", "refund policy for WhatsApp automation"])("avoids unrelated policies for %s", q=>{
  expect(salesAnswer(q)).toContain("/contact");
  expect(salesAnswer(q)).not.toContain("/cookies");
});

it.each([
  ["I sent the transfer, did you receive it?", /cannot verify/i],
  ["I paid yesterday. Is it confirmed?", /cannot verify/i],
  ["Is the ₦10,000 audit refundable for all customers?", /cannot verify/i],
  ["How much for a WhatsApp bot for my SME?", /written quote/i],
  ["Can you promise twice the revenue? Name your clients", /cannot guarantee/i],
  ["Can my restaurant take WhatsApp orders?", /kitchen|staff/i],
  ["Can I chat with a real person please?", /contact/],
  ["I'd like a revenue audit for my business", /#revenue-concierge/],
])("handles commercial paraphrases before retrieval: %s", (q, expected) => {
  expect(salesAnswer(q)).toMatch(expected);
  expect(salesAnswer(q)).not.toMatch(/₦|\$10|checkout-link/i);
});
