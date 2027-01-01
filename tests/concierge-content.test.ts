import { readFile } from "node:fs/promises";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ConciergeSection } from "@/components/concierge/ConciergeSection";
import { SHADOWSPARK_WHATSAPP_NUMBER, shadowsparkWhatsAppUrl } from "@/lib/contact-channels";

const root = process.cwd();
const conciergeFiles = [
  "src/components/concierge/RevenueConciergeDemo.tsx",
  "src/components/concierge/ConciergeSection.tsx",
  "src/components/concierge/AuditBookingModal.tsx",
  "src/components/concierge/auditLeadClient.ts",
  "src/lib/concierge/scenarios.ts",
];

describe("revenue concierge content honesty", () => {
  it("labels the home page section as a demo with sample data", () => {
    const markup = renderToStaticMarkup(createElement(ConciergeSection));
    expect(markup).toContain("Interactive demo · sample businesses and sample data");
    expect(markup).toContain("made up for this");
    expect(markup).toContain("Demo · sample data");
    expect(markup).toContain('id="revenue-concierge"');
  });

  it("makes no fabricated metric, testimonial or adoption claims", async () => {
    const text = (await Promise.all(conciergeFiles.map((f) => readFile(path.join(root, f), "utf8")))).join("\n");
    expect(text).not.toMatch(/Confidence: \d/);
    expect(text).not.toMatch(/(?<!\[)\d+(\.\d+)?\s?%(?!\])/);
    expect(text).not.toMatch(/testimonial|trusted by|Zero Hallucination/i);
    expect(text).not.toContain("#SS-409");
    expect(text).not.toMatch(/Live API|Test Live on WhatsApp/);
  });

  it("uses the site's single WhatsApp number everywhere", async () => {
    expect(shadowsparkWhatsAppUrl()).toBe(`https://wa.me/${SHADOWSPARK_WHATSAPP_NUMBER}`);
    for (const f of [...conciergeFiles, "src/app/demo/page.tsx"]) {
      const source = await readFile(path.join(root, f), "utf8");
      expect(source, f).not.toMatch(/wa\.me\/\d/);
      expect(source, f).not.toMatch(/"234\d{10}"/);
    }
  });

  it("places the section on the home page", async () => {
    const home = await readFile(path.join(root, "src/app/page.tsx"), "utf8");
    expect(home).toContain("<ConciergeSection />");
  });
});

it("offers restaurant discovery from the home page without requiring external chat", () => {
  const html = renderToStaticMarkup(createElement(ConciergeSection));
  expect(html.includes("Can you automate restaurant orders?")).toBe(true);
  expect(html.includes("Request an audit")).toBe(true);
});
