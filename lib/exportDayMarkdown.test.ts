import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSampleExecutable, buildSeedScripts } from "./onboarding";
import {
  EXPORT_DAY_MD_LABEL,
  EXPORTED_DAY_MD_TOAST,
  downloadDayMarkdown,
  exportDayMarkdownFilename,
  formatDayMarkdown,
} from "./exportDayMarkdown";
import type { Package } from "./types";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function src(rel: string) {
  return readFileSync(resolve(root, rel), "utf8");
}

describe("export day Markdown", () => {
  const scripts = buildSeedScripts();
  const executable = buildSampleExecutable(scripts, "2026-11-05", "day-1");

  it("names the download scriptlabos-day-YYYY-MM-DD.md", () => {
    expect(exportDayMarkdownFilename("2026-11-05")).toBe(
      "scriptlabos-day-2026-11-05.md"
    );
  });

  it("formats today's planned scripts as clean Markdown", () => {
    const markdown = formatDayMarkdown({
      date: "2026-11-05",
      executable,
      scripts,
      packages: [],
    });
    expect(markdown.startsWith("# ScriptLabOS day 2026-11-05\n")).toBe(true);
    expect(markdown).toContain("## 07:00 Morning Breathwork");
    expect(markdown).toContain("- Duration: 10m");
    expect(markdown).toContain("- Intent: Boot the nervous system before caffeine.");
    expect(markdown).toContain("  - Sit upright, eyes closed");
    expect(markdown).toContain("## 08:00 Deep Read");
    expect(markdown).toContain("## 21:00 Evening Reflection");
    expect(markdown).not.toContain(" & ");
    expect(markdown.endsWith("\n")).toBe(true);
  });

  it("includes package slots and an empty-day line", () => {
    const breath = scripts.find((script) => script.title === "Morning Breathwork");
    const read = scripts.find((script) => script.title === "Deep Read");
    expect(breath && read).toBeTruthy();
    const pkg: Package = {
      id: "pkg-morning",
      name: "morning.pkg",
      title: "Morning Routine",
      scriptIds: [breath!.id, read!.id],
      createdAt: "2026-11-05T00:00:00.000Z",
    };
    const withPackage = formatDayMarkdown({
      date: "2026-11-05",
      executable: {
        id: "day-pkg",
        date: "2026-11-05",
        status: "draft",
        slots: [{ time: "07:00", packageId: pkg.id }],
      },
      scripts,
      packages: [pkg],
    });
    expect(withPackage).toContain("## 07:00 Morning Routine");
    expect(withPackage).toContain("  - Morning Breathwork (10m)");
    expect(withPackage).toContain("  - Deep Read (25m)");

    const empty = formatDayMarkdown({
      date: "2026-11-05",
      executable: undefined,
      scripts,
      packages: [],
    });
    expect(empty).toContain("No scripts planned yet.");
  });

  it("downloads the Markdown file in one click", () => {
    const saved: { filename: string; contents: string }[] = [];
    const result = downloadDayMarkdown(
      { date: "2026-11-05", executable, scripts, packages: [] },
      (filename, contents) => {
        saved.push({ filename, contents });
      }
    );
    expect(result.filename).toBe("scriptlabos-day-2026-11-05.md");
    expect(saved).toHaveLength(1);
    expect(saved[0]?.filename).toBe("scriptlabos-day-2026-11-05.md");
    expect(saved[0]?.contents).toContain("## 07:00 Morning Breathwork");
  });

  it("wires Export day (.md) next to Copy today's script", () => {
    const actions = src("components/ReturnLoopActions.tsx");
    expect(EXPORT_DAY_MD_LABEL).toBe("Export day (.md)");
    expect(EXPORTED_DAY_MD_TOAST).toBe("Exported today's script");
    expect(actions).toContain("EXPORT_DAY_MD_LABEL");
    expect(actions).toContain("EXPORTED_DAY_MD_TOAST");
    expect(actions).toContain('data-testid="export-day-md"');
    expect(actions).toContain('data-testid="copy-today-script"');
    const copyAt = actions.indexOf('data-testid="copy-today-script"');
    const exportAt = actions.indexOf('data-testid="export-day-md"');
    const endAt = actions.indexOf('data-testid="end-day-roll"');
    const resetAt = actions.indexOf('data-testid="reset-sample-day"');
    expect(copyAt).toBeGreaterThan(-1);
    expect(exportAt).toBeGreaterThan(copyAt);
    expect(endAt).toBeGreaterThan(exportAt);
    expect(resetAt).toBeGreaterThan(endAt);
    expect(actions).toContain("min-h-11");
    expect(actions).toContain("flex-wrap");
    expect(actions).not.toMatch(/ & /);
  });
});
