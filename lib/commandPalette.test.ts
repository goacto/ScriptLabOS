import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { emptyState } from "./storage";
import {
  QUICK_ADD_LABEL,
  QUICK_ADD_TOAST,
  quickAddTask,
} from "./quickAddTask";
import { END_DAY_ROLL_LABEL } from "./endDayRoll";
import { EXPORT_DAY_MD_LABEL } from "./exportDayMarkdown";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function src(rel: string) {
  return readFileSync(resolve(root, rel), "utf8");
}

describe("Cmd+K command palette", () => {
  it("opens with Cmd+K or Ctrl+K and exposes a 44px mobile tap button", () => {
    const palette = src("components/CommandPalette.tsx");
    expect(palette).toContain('e.key.toLowerCase() === "k"');
    expect(palette).toContain("e.metaKey || e.ctrlKey");
    expect(palette).toContain('data-testid="command-palette-open"');
    expect(palette).toContain("min-h-11");
    expect(palette).toContain("min-w-11");
    expect(palette).toContain('aria-label="Open command palette"');
    expect(src("components/NavBar.tsx")).toContain(
      'data-testid="command-palette-open"'
    );
    expect(src("components/NavBar.tsx")).toContain("min-h-11");
    expect(src("app/layout.tsx")).toContain("<CommandPalette />");
  });

  it("can quick-add a task and trigger export and end-day roll", () => {
    const palette = src("components/CommandPalette.tsx");
    expect(palette).toContain("QUICK_ADD_LABEL");
    expect(palette).toContain("EXPORT_DAY_MD_LABEL");
    expect(palette).toContain("END_DAY_ROLL_LABEL");
    expect(palette).toContain("commitQuickAddTask");
    expect(palette).toContain("exportTodayMarkdown");
    expect(palette).toContain("commitEndDayRoll");
    expect(QUICK_ADD_LABEL).toBe("Quick add task");
    expect(EXPORT_DAY_MD_LABEL).toBe("Export day (.md)");
    expect(END_DAY_ROLL_LABEL).toBe("End Day and Roll Unfinished");
    expect(palette).not.toMatch(/ & /);
  });

  it("places a quick-added task on the first empty hour of today", () => {
    const result = quickAddTask("Walk after lunch", emptyState, "2026-11-05");
    expect(result).not.toBeNull();
    expect(result?.script.title).toBe("Walk after lunch");
    expect(result?.placed).toBe(true);
    expect(result?.toast).toBe(QUICK_ADD_TOAST);
    const placed = result?.executable.slots.find(
      (slot) => slot.scriptId === result.script.id
    );
    expect(placed?.time).toBe("05:00");
    expect(quickAddTask("   ", emptyState, "2026-11-05")).toBeNull();
  });
});
