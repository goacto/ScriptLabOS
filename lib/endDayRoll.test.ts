import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSampleExecutable, buildSeedScripts } from "./onboarding";
import {
  END_DAY_ROLL_LABEL,
  END_DAY_ROLL_NONE_TOAST,
  END_DAY_ROLL_TOAST,
  emptyDayExecutable,
  rollUnfinishedDay,
} from "./endDayRoll";
import type { Executable, GssFile, Package } from "./types";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function src(rel: string) {
  return readFileSync(resolve(root, rel), "utf8");
}

function withCompletedRun(script: GssFile, at: string): GssFile {
  return {
    ...script,
    runs: [
      ...script.runs,
      { at, completed: true, durationMin: script.durationMin, kind: "session" },
    ],
  };
}

describe("End Day and Roll Unfinished", () => {
  const date = "2026-11-05";
  const tomorrow = "2026-11-06";

  it("keeps completed items on today and rolls unfinished items to tomorrow", () => {
    const scripts = buildSeedScripts();
    const executable = buildSampleExecutable(scripts, date, "day-today");
    const breath = scripts.find((script) => script.title === "Morning Breathwork");
    const read = scripts.find((script) => script.title === "Deep Read");
    const reflect = scripts.find((script) => script.title === "Evening Reflection");
    expect(breath && read && reflect).toBeTruthy();

    const nextScripts = scripts.map((script) =>
      script.id === breath!.id
        ? withCompletedRun(script, "2026-11-05T12:00:00.000Z")
        : script
    );

    const result = rollUnfinishedDay({
      today: date,
      executables: [executable],
      scripts: nextScripts,
      packages: [],
    });

    expect(result.completedCount).toBe(1);
    expect(result.rolledCount).toBe(2);
    expect(result.keptOnToday).toBe(0);
    expect(result.toast).toBe(END_DAY_ROLL_TOAST);

    const todayBreath = result.today.slots.find((slot) => slot.time === "07:00");
    const todayRead = result.today.slots.find((slot) => slot.time === "08:00");
    const todayReflect = result.today.slots.find((slot) => slot.time === "21:00");
    expect(todayBreath?.scriptId).toBe(breath!.id);
    expect(todayRead?.scriptId).toBeUndefined();
    expect(todayReflect?.scriptId).toBeUndefined();
    expect(result.today.completedScriptIds).toEqual([breath!.id]);

    const tomorrowRead = result.tomorrow.slots.find((slot) => slot.time === "08:00");
    const tomorrowReflect = result.tomorrow.slots.find(
      (slot) => slot.time === "21:00"
    );
    expect(result.tomorrow.date).toBe(tomorrow);
    expect(tomorrowRead?.scriptId).toBe(read!.id);
    expect(tomorrowReflect?.scriptId).toBe(reflect!.id);
    expect(
      result.tomorrow.slots.some((slot) => slot.scriptId === breath!.id)
    ).toBe(false);
  });

  it("does not drop unfinished items when tomorrow already uses that hour", () => {
    const scripts = buildSeedScripts();
    const todayExe = buildSampleExecutable(scripts, date, "day-today");
    const read = scripts.find((script) => script.title === "Deep Read");
    const hydrate = scripts.find((script) => script.title === "Hydrate + Stretch");
    expect(read).toBeTruthy();

    const extra: GssFile = hydrate ?? {
      ...scripts[0],
      id: "hydrate-extra",
      title: "Hydrate + Stretch",
    };
    const tomorrowExe: Executable = emptyDayExecutable(tomorrow, "day-tomorrow");
    tomorrowExe.slots = tomorrowExe.slots.map((slot) =>
      slot.time === "08:00" ? { time: "08:00", scriptId: extra.id } : slot
    );

    const result = rollUnfinishedDay({
      today: date,
      executables: [todayExe, tomorrowExe],
      scripts: hydrate ? scripts : [...scripts, extra],
      packages: [],
    });

    expect(
      result.tomorrow.slots.some((slot) => slot.scriptId === extra.id)
    ).toBe(true);
    expect(
      result.tomorrow.slots.some((slot) => slot.scriptId === read!.id)
    ).toBe(true);
    const placedRead = result.tomorrow.slots.find(
      (slot) => slot.scriptId === read!.id
    );
    expect(placedRead?.time).not.toBe("08:00");
    expect(
      result.today.slots.some((slot) => slot.scriptId === read!.id)
    ).toBe(false);
  });

  it("is idempotent and reports when nothing is unfinished", () => {
    const scripts = buildSeedScripts();
    const executable = buildSampleExecutable(scripts, date, "day-today");
    const first = rollUnfinishedDay({
      today: date,
      executables: [executable],
      scripts,
      packages: [],
    });
    const second = rollUnfinishedDay({
      today: date,
      executables: [first.today, first.tomorrow],
      scripts,
      packages: [],
    });
    expect(second.rolledCount).toBe(0);
    expect(second.toast).toBe(END_DAY_ROLL_NONE_TOAST);
    const tomorrowIds = first.tomorrow.slots
      .map((slot) => slot.scriptId)
      .filter(Boolean);
    const secondIds = second.tomorrow.slots
      .map((slot) => slot.scriptId)
      .filter(Boolean);
    expect(secondIds).toEqual(tomorrowIds);
  });

  it("rolls an unfinished package as one item", () => {
    const scripts = buildSeedScripts();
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
    const executable: Executable = {
      id: "day-pkg",
      date,
      status: "draft",
      slots: emptyDayExecutable(date).slots.map((slot) =>
        slot.time === "07:00" ? { time: "07:00", packageId: pkg.id } : slot
      ),
    };
    const result = rollUnfinishedDay({
      today: date,
      executables: [executable],
      scripts,
      packages: [pkg],
    });
    expect(result.rolledCount).toBe(1);
    expect(
      result.today.slots.find((slot) => slot.time === "07:00")?.packageId
    ).toBeUndefined();
    expect(
      result.tomorrow.slots.find((slot) => slot.time === "07:00")?.packageId
    ).toBe(pkg.id);
  });

  it("wires the daily workspace button and keeps copy free of ampersands", () => {
    const actions = src("components/ReturnLoopActions.tsx");
    expect(END_DAY_ROLL_LABEL).toBe("End Day and Roll Unfinished");
    expect(actions).toContain("END_DAY_ROLL_LABEL");
    expect(actions).toContain('data-testid="end-day-roll"');
    expect(actions).toContain("min-h-11");
    expect(actions).not.toMatch(/ & /);
    expect(src("lib/endDayRoll.ts")).not.toMatch(/ & /);
    expect(src("lib/endDayRoll.ts")).not.toMatch(/Zach|Etched/);
  });
});
