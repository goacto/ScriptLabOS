import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CANONICAL_HREF,
  CANONICAL_LINK_MARKUP,
  canonicalHrefsFromHtml,
} from "./canonical";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function src(rel: string) {
  return readFileSync(resolve(root, rel), "utf8");
}

describe("canonical tag", () => {
  it("declares the production canonical href with a trailing slash", () => {
    expect(CANONICAL_HREF).toBe("https://scriptlabos.goacto.com/");
    expect(CANONICAL_LINK_MARKUP).toBe(
      '<link rel="canonical" href="https://scriptlabos.goacto.com/">'
    );
    const layout = src("app/layout.tsx");
    expect(layout).toContain("CANONICAL_HREF");
    expect(layout).toContain('rel="canonical"');
    expect(layout).toContain("href={CANONICAL_HREF}");
  });

  it("reads the exact canonical href from rendered HTML", () => {
    const html = `<!doctype html><html><head>${CANONICAL_LINK_MARKUP}</head><body></body></html>`;
    expect(canonicalHrefsFromHtml(html)).toEqual([
      "https://scriptlabos.goacto.com/",
    ]);
    expect(
      canonicalHrefsFromHtml(
        '<link rel="canonical" href="https://scriptlabos.goacto.com"/>'
      )
    ).toEqual(["https://scriptlabos.goacto.com"]);
  });

  it("finds the accurate canonical tag in the production build when present", () => {
    const built = resolve(root, ".next/server/app/index.html");
    if (!existsSync(built)) return;
    const html = readFileSync(built, "utf8");
    expect(html).toContain(
      '<link rel="canonical" href="https://scriptlabos.goacto.com/"'
    );
    expect(canonicalHrefsFromHtml(html)).toEqual([
      "https://scriptlabos.goacto.com/",
    ]);
  });
});
