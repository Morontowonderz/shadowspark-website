import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import TawkChat from "@/components/chat/TawkChat";

vi.mock("next/script", () => ({ default: "script" }));

const embedUrl = "https://embed.tawk.to/6b0c0ad4bd9d353d05b0dc2b/1k8jgkkr6";

function fixture(existingScript = false) {
  const scripts: Record<string, unknown>[] = existingScript
    ? [{ src: embedUrl }]
    : [];
  const window: { Tawk_API?: object; Tawk_LoadStart?: Date } = {};
  const document = {
    getElementById: (id: string) => scripts.find((script) => script.id === id),
    querySelector: (selector: string) =>
      selector === `script[src="${embedUrl}"]`
        ? scripts.find((script) => script.src === embedUrl)
        : null,
    createElement: vi.fn(() => {
      const script: Record<string, unknown> = {};
      script.setAttribute = (name: string, value: string) => {
        script[name] = value;
      };
      return script;
    }),
    head: {
      appendChild: vi.fn((script: Record<string, unknown>) => scripts.push(script)),
    },
  };
  const run = () => runInNewContext(TawkChat().props.children, { window, document });
  return { scripts, window, document, run };
}

describe("site-wide Tawk chat", () => {
  it("defers its stable bootstrap until after hydration", () => {
    const script = TawkChat();
    expect(script.props.id).toBe("tawk-chat-bootstrap");
    expect(script.props.strategy).toBe("afterInteractive");
  });

  it("loads Stephen's exact public embed asynchronously with vendor attributes", () => {
    const { run, scripts, window } = fixture();
    run();
    expect(scripts).toHaveLength(1);
    expect(scripts[0]).toMatchObject({
      id: "tawk-chat-embed",
      src: embedUrl,
      async: true,
      charset: "UTF-8",
      crossorigin: "*",
    });
    expect(window.Tawk_API).toEqual({});
    expect(window.Tawk_LoadStart).toBeDefined();
  });

  it("does not inject again or reset vendor state on repeated execution", () => {
    const { run, scripts, window, document } = fixture();
    run();
    const api = window.Tawk_API;
    const loadStart = window.Tawk_LoadStart;
    run();
    run();
    expect(scripts).toHaveLength(1);
    expect(document.head.appendChild).toHaveBeenCalledTimes(1);
    expect(window.Tawk_API).toBe(api);
    expect(window.Tawk_LoadStart).toBe(loadStart);
  });

  it("recognizes the same embed even if another loader omitted our id", () => {
    const { run, scripts, document } = fixture(true);
    run();
    expect(scripts).toHaveLength(1);
    expect(document.createElement).not.toHaveBeenCalled();
  });

  it("preserves existing Tawk configuration without adding visitor data", () => {
    const { run, window } = fixture();
    const api = { onLoad: vi.fn() };
    const loadStart = new Date(0);
    window.Tawk_API = api;
    window.Tawk_LoadStart = loadStart;
    run();
    expect(window.Tawk_API).toBe(api);
    expect(window.Tawk_LoadStart).toBe(loadStart);
    expect(Object.keys(api)).toEqual(["onLoad"]);
    expect(api.onLoad).not.toHaveBeenCalled();
  });

  it("mounts once at the shared root, replacing both old floating assistants", () => {
    const root = readFileSync("src/app/layout.tsx", "utf8");
    const demo = readFileSync("src/app/demo/[slug]/page.tsx", "utf8");
    expect(root.match(/<TawkChat\s*\/>/g)).toHaveLength(1);
    expect(root).not.toContain("ChatWidget");
    expect(demo).not.toContain("AssistantBubble");
  });

  it("does not couple the bootstrap to application data or chat APIs", () => {
    const bootstrap = TawkChat().props.children as string;
    for (const forbidden of [
      "setAttributes", "visitor", "localStorage", "sessionStorage",
      "document.cookie", "/api/chat", "/api/assistant", "fetch(",
    ]) {
      expect(bootstrap).not.toContain(forbidden);
    }
  });

  it("discloses third-party support data and functional storage", () => {
    const privacy = readFileSync("src/app/(marketing)/privacy/page.tsx", "utf8");
    const cookies = readFileSync("src/app/(marketing)/cookies/page.tsx", "utf8");
    expect(privacy).toContain("Tawk.to");
    expect(privacy).toContain("not automatically supplied");
    expect(cookies).toContain("Tawk.to");
    expect(cookies).toContain("browser storage");
  });
});
