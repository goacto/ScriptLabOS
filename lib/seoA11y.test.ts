import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function src(rel: string) {
  return readFileSync(resolve(root, rel), "utf8");
}

describe("robots, sitemap, and WCAG landmarks", () => {
  it("publishes robots.txt and sitemap.xml for the production origin", () => {
    const robots = src("public/robots.txt");
    const sitemap = src("public/sitemap.xml");
    expect(robots).toContain("User-agent: *");
    expect(robots).toContain("Allow: /");
    expect(robots).toContain(
      "Sitemap: https://scriptlabos.goacto.com/sitemap.xml"
    );
    expect(sitemap).toContain("https://scriptlabos.goacto.com/");
    expect(sitemap).toContain(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    );
  });

  it("adds a skip link, main landmark, and 44px landing taps", () => {
    const layout = src("app/layout.tsx");
    const splash = src("components/Splash.tsx");
    const footer = src("components/EcosystemFooter.tsx");
    const css = src("app/globals.css");
    expect(layout).toContain('href="#main-content"');
    expect(layout).toContain("Skip to content");
    expect(layout).toContain('<main id="main-content">');
    expect(css).toContain(".skip-link");
    expect(css).toContain("min-height: 44px");
    expect(splash).toContain("min-h-11");
    expect(splash).not.toContain("min-h-[40px]");
    expect(footer).toContain("min-h-11");
    expect(footer).not.toContain("min-h-[40px]");
    expect(layout).not.toMatch(/Zach|Etched/);
    expect(layout).not.toMatch(/ & /);
  });
});
