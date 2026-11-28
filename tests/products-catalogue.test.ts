import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import sitemap from "@/app/sitemap";
import { ProductCard } from "@/components/products/ProductCard";
import { navigationLinks, usesCorporatePageLandmarks } from "@/lib/navigation";
import {
  featuredProducts,
  getProduct,
  productCategories,
  productStatuses,
  products,
  productsByCategory,
} from "@/lib/products";
import { SITE_URL } from "@/lib/seo";

describe("product catalogue", () => {
  it("gives every product a unique URL-safe slug", () => {
    const slugs = products.map((product) => product.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("uses only known statuses and categories and fills every field", () => {
    for (const product of products) {
      expect(productStatuses).toContain(product.status);
      expect(productCategories).toContain(product.category);
      expect(product.name.trim()).not.toBe("");
      expect(product.tagline.trim()).not.toBe("");
      expect(product.summary.trim()).not.toBe("");
      expect(product.highlights.length).toBeGreaterThan(0);
      expect(product.platforms.length).toBeGreaterThan(0);
      expect(product.stack.length).toBeGreaterThan(0);
    }
  });

  it("links out only over https and only for live products", () => {
    for (const product of products) {
      if (!product.liveUrl) continue;
      expect(product.liveUrl).toMatch(/^https:\/\//);
      expect(product.status).toBe("Live");
    }
  });

  it("makes no unsupported adoption or performance claims", () => {
    const text = JSON.stringify(products).toLowerCase();
    for (const claim of [
      "trusted by",
      "customers use",
      "users",
      "uptime",
      "% faster",
      "award",
      "leading",
      "best",
    ]) {
      expect(text).not.toContain(claim);
    }
  });

  it("leaves out forks, betting and investment demos", () => {
    const names = products.map((product) => product.slug).join(" ");
    for (const excluded of [
      "rea",
      "betforge",
      "etoro",
      "evestime",
      "global-invest",
      "zenith",
    ]) {
      expect(names.split(" ")).not.toContain(excluded);
    }
  });

  it("features three products on the home page and groups all of them", () => {
    expect(featuredProducts()).toHaveLength(3);
    const grouped = productsByCategory().flatMap((group) => group.items);
    expect(grouped).toHaveLength(products.length);
    expect(getProduct("lodgist")?.liveUrl).toBe("https://lodgist.online");
    expect(getProduct("does-not-exist")).toBeUndefined();
  });

  it("renders a card that links to the product detail page", () => {
    const product = getProduct("chatforge");
    expect(product).toBeDefined();
    const markup = renderToStaticMarkup(
      createElement(ProductCard, { product: product! }),
    );
    expect(markup).toContain('href="/products/chatforge"');
    expect(markup).toContain("In development");
  });
});

describe("product routes", () => {
  it("lists Products in the primary navigation", () => {
    expect(navigationLinks.some((link) => link.href === "/products")).toBe(
      true,
    );
  });

  it("gives product pages the corporate header, main and footer", () => {
    expect(usesCorporatePageLandmarks("/products")).toBe(true);
    expect(usesCorporatePageLandmarks("/products/lodgist")).toBe(true);
    expect(usesCorporatePageLandmarks("/productsfoo")).toBe(false);
  });

  it("adds the catalogue and every product page to the sitemap", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toContain(`${SITE_URL}/products`);
    for (const product of products) {
      expect(urls).toContain(`${SITE_URL}/products/${product.slug}`);
    }
  });
});
