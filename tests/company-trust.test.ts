import { readFile } from "node:fs/promises";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import AboutPage from "@/app/(marketing)/about/page";
import { TrustSignals } from "@/components/marketing/TrustSignals";
import { About } from "@/components/sections/About";
import { CompanyHero } from "@/components/sections/CompanyHero";
import { company, practiceAreas, trustSignals } from "@/lib/company";

const repositoryRoot = process.cwd();

async function exists(relativePath: string): Promise<boolean> {
  try {
    await readFile(path.join(repositoryRoot, relativePath));
    return true;
  } catch {
    return false;
  }
}

const unsupportedClaims = [
  /trusted by/i,
  /\bclients?\b/i,
  /testimonial/i,
  /\buptime\b/i,
  /\bSLA\b/,
  /certified/i,
  /bank-grade/i,
  /\d+(\.\d+)?\s?%/,
  /\b\d{2,}\+?\s+(users|customers|businesses|companies)\b/i,
];

describe("company facts and trust signals", () => {
  it("names the founder and the country", () => {
    expect(company.founder.name).toBe("Stephen Okoronkwo");
    expect(company.country).toBe("Nigeria");
  });

  it("makes no unsupported adoption, certification or performance claims", () => {
    const text = JSON.stringify({ company, trustSignals, practiceAreas });
    for (const claim of unsupportedClaims) expect(text).not.toMatch(claim);
  });

  it("renders every trust signal", () => {
    const markup = renderToStaticMarkup(createElement(TrustSignals));
    for (const signal of trustSignals) expect(markup).toContain(signal.title);
  });
});

describe("company home hero", () => {
  it("replaces the fintech pilot hero on the home page", async () => {
    const home = await readFile(
      path.join(repositoryRoot, "src/app/page.tsx"),
      "utf8",
    );
    expect(home).toContain("<CompanyHero />");
    expect(home).not.toContain("EnterpriseHero");
  });

  it("leads with the company and links to products, contact and Lodgist", () => {
    const markup = renderToStaticMarkup(createElement(CompanyHero));
    expect(markup).toContain("<h1");
    expect(markup).toContain("ShadowSpark Technologies");
    expect(markup).toContain('href="/products"');
    expect(markup).toContain('href="/contact"');
    expect(markup).toContain('href="https://lodgist.online"');
    expect(markup).toContain('data-analytics="lodgist-cta-home_hero"');
    expect(markup).toContain("live workflow workspace");
  });

  it("renders the founder and Lagos regional credibility block on the homepage About section", () => {
    const markup = renderToStaticMarkup(createElement(About));
    expect(markup).toContain("Built by");
    expect(markup).toContain("Stephen Okoronkwo");
    expect(markup).toContain("Lagos, Nigeria");
    expect(markup).toContain(company.linkedinUrl);
  });
});

describe("about page", () => {
  it("introduces the founder, the portfolio and the trust signals", () => {
    const markup = renderToStaticMarkup(createElement(AboutPage));
    expect(markup).toContain("Stephen Okoronkwo");
    expect(markup).toContain("Our portfolio");
    expect(markup).toContain("Lodgist");
    expect(markup).toContain(trustSignals[0].title);
    expect(markup).not.toContain("<main");
    for (const claim of unsupportedClaims) expect(markup).not.toMatch(claim);
  });
});

describe("removed unsupported claims", () => {
  it("keeps components with unverified claims off live pages", async () => {
    expect(await exists("src/components/sections/Hero.tsx")).toBe(false);
    expect(await exists("src/components/sections/EnterpriseHero.tsx")).toBe(
      false,
    );
    // TrustedByStrip stays only because _archive/ still imports it.
    const home = await readFile(
      path.join(repositoryRoot, "src/app/page.tsx"),
      "utf8",
    );
    expect(home).not.toContain("TrustedByStrip");
  });
});
