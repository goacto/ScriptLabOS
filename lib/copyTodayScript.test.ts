import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSampleExecutable, buildSeedScripts } from "./onboarding";
import {
  COPIED_TODAY_SCRIPT_TOAST,
  COPY_TODAY_SCRIPT_LABEL,
  copyTextToClipboard,
  copyTodayScript,
  formatTodayScript,
} from "./copyTodayScript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function src(rel: string) {
  return readFileSync(resolve(root, rel), "utf8");
}

describe("copy today's script", () => {
  const scripts = buildSeedScripts();
  const executable = buildSampleExecutable(scripts, "2026-11-05", "day-1");

  it("formats today's planned scripts as plain text", () => {
    const text = formatTodayScript({
      date: "2026-11-05",
      executable,
      scripts,
      packages: [],
    });
    expect(text).toContain("Today's script for 2026-11-05");
    expect(text).toContain("07:00  Morning Breathwork (10m)");
    expect(text).toContain("08:00  Deep Read (25m)");
    expect(text).toContain("21:00  Evening Reflection (15m)");
    expect(text).not.toContain(" & ");
  });

  it("copies through the Clipboard API and falls back when it fails", async () => {
    const written: string[] = [];
    const ok = await copyTodayScript(
      { date: "2026-11-05", executable, scripts, packages: [] },
      {
        clipboard: {
          writeText: async (value) => {
            written.push(value);
          },
        },
      }
    );
    expect(ok).toBe(true);
    expect(written[0]).toContain("Morning Breathwork");

    const fallbackCalls: string[] = [];
    const recovered = await copyTextToClipboard("hello", {
      clipboard: {
        writeText: async () => {
          throw new Error("blocked");
        },
      },
      fallback: (value) => {
        fallbackCalls.push(value);
        return true;
      },
    });
    expect(recovered).toBe(true);
    expect(fallbackCalls).toEqual(["hello"]);
  });

  it("wires the copy button and toast confirmation in the UI", () => {
    const actions = src("components/ReturnLoopActions.tsx");
    const dashboard = src("app/dashboard/page.tsx");
    const day = src("components/DayBuilder.tsx");
    expect(COPY_TODAY_SCRIPT_LABEL).toBe("Copy today's script");
    expect(COPIED_TODAY_SCRIPT_TOAST).toBe("Copied today's script");
    expect(actions).toContain("COPY_TODAY_SCRIPT_LABEL");
    expect(actions).toContain("COPIED_TODAY_SCRIPT_TOAST");
    expect(actions).toContain('data-testid="copy-today-script"');
    expect(actions).toContain('data-testid="copy-today-toast"');
    expect(actions).toContain('data-testid="reset-sample-day"');
    expect(dashboard).toContain("<ReturnLoopActions");
    expect(day).toContain("<ReturnLoopActions");
    expect(day).toContain("persistTodayExecutable");
  });
});
