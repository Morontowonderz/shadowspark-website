import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { MORNICA } from "@/lib/products";

describe("Moronto Music (Mornica) product section", () => {
  it("links to the GitHub Pages download page, not a raw Drive file", () => {
    expect(MORNICA.downloadPage).toBe("https://morontowonderz.github.io/Moronto-music-app/download.html");
    expect(MORNICA.downloadPage).not.toContain("drive.google.com");
  });

  it("states the honest release status", () => {
    expect(MORNICA.status).toMatch(/Not yet on Google Play/);
  });

  it("ships the preview image locally", () => {
    expect(existsSync(join(process.cwd(), "public", MORNICA.previewImage))).toBe(true);
  });

  it("is mounted on the home page", () => {
    const page = readFileSync(join(process.cwd(), "src/app/page.tsx"), "utf8");
    expect(page).toContain("<MornicaProduct />");
  });
});

describe("Mornica demo media", () => {
  it("ships the demo video, poster and screenshots locally", () => {
    for (const p of [MORNICA.demoVideo, MORNICA.demoPoster, ...MORNICA.screenshots.map((s) => s.src)]) {
      expect(existsSync(join(process.cwd(), "public", p))).toBe(true);
    }
  });

  it("does not advertise features the app does not have", () => {
    const copy = [MORNICA.tagline, ...MORNICA.highlights].join(" ").toLowerCase();
    for (const banned of ["catalog", "pro plan", "users", "million"]) {
      expect(copy).not.toContain(banned);
    }
    expect(copy).not.toMatch(/\bstream(s|ing)? (music|songs)/);
  });
});
