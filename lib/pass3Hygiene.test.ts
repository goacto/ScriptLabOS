import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function src(rel: string) {
  return readFileSync(resolve(root, rel), "utf8");
}

function readPng(rel: string) {
  const buf = readFileSync(resolve(root, rel));
  expect(buf.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    bytes: buf.length,
  };
}

function anchorTag(source: string, testId: string) {
  const tag = source.match(
    new RegExp(`<a\\b[^>]*data-testid="${testId}"[^>]*>`)
  );
  expect(tag, testId).not.toBeNull();
  return tag?.[0] ?? "";
}

describe("Pass 3 share card and tap targets", () => {
  it("declares the og:image asset and large twitter card", () => {
    const layout = src("app/layout.tsx");
    expect(layout).toContain(
      'url: "https://scriptlabos.goacto.com/og-image.png"'
    );
    expect(layout).toContain('card: "summary_large_image"');
    expect(layout).toContain(
      'images: ["https://scriptlabos.goacto.com/og-image.png"]'
    );
    const png = readPng("public/og-image.png");
    expect(png.width).toBe(1200);
    expect(png.height).toBe(630);
    expect(png.bytes).toBeGreaterThan(1000);
  });

  it("gives splash and footer links a 40px tap target", () => {
    const footer = src("components/EcosystemFooter.tsx");
    const splash = src("components/Splash.tsx");
    expect(footer).toContain("min-h-[40px]");
    expect(splash).toContain("min-h-[40px]");

    for (const testId of [
      "focus-log-link",
      "mindscape-link",
      "free-book-guide",
      "goacto-games-tools",
    ]) {
      const tag = anchorTag(footer, testId);
      const usesSharedClass = tag.includes("className={linkClass}");
      const usesInlineClass = tag.includes("min-h-[40px]");
      expect(usesSharedClass || usesInlineClass, testId).toBe(true);
    }
    expect(footer).toMatch(/linkClass[\s\S]*min-h-\[40px\]/);
  });

  it("keeps new customer-facing copy free of ampersands", () => {
    const files = [
      "components/ReturnLoopActions.tsx",
      "lib/copyTodayScript.ts",
      "lib/exportDayMarkdown.ts",
      "lib/sampleDayEdits.ts",
      "app/layout.tsx",
    ];
    for (const file of files) {
      const text = src(file)
        .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
      expect(text, file).not.toMatch(/ & /);
      expect(text, file).not.toMatch(/&amp;/);
    }
  });
});
