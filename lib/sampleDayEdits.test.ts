import { describe, expect, it } from "vitest";
import { emptyState } from "./storage";
import { reducer } from "./reducer";
import { sampleDayStart } from "./onboarding";
import {
  RESET_SAMPLE_DAY_LABEL,
  SAMPLE_DAY_EDITS_KEY,
  applySampleDayEdits,
  clearSampleDayEdits,
  loadSampleDayEdits,
  persistTodayExecutable,
  restoreDefaultSampleDay,
  saveSampleDayEdits,
  type StorageLike,
} from "./sampleDayEdits";
import type { Executable, ScriptLabState } from "./types";

function memoryStorage(initial: Record<string, string> = {}): StorageLike {
  const data = { ...initial };
  return {
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

function editedDay(base: Executable): Executable {
  return {
    ...base,
    slots: base.slots.map((slot) =>
      slot.time === "07:00" ? { time: slot.time } : slot
    ),
  };
}

describe("sample-day localStorage persistence", () => {
  it("saves edits and restores them after a simulated reload", () => {
    const storage = memoryStorage();
    const start = sampleDayStart(new Date(2026, 10, 5, 9));
    const edited = editedDay(start.executable);

    persistTodayExecutable(edited, storage);
    expect(storage.getItem(SAMPLE_DAY_EDITS_KEY)).toContain(edited.id);

    const loaded = loadSampleDayEdits(storage);
    expect(loaded?.date).toBe(start.executable.date);
    expect(
      loaded?.executable.slots.find((slot) => slot.time === "07:00")?.scriptId
    ).toBeUndefined();

    const hydrated: ScriptLabState = {
      ...emptyState,
      profile: start.profile,
      scripts: start.scripts,
      executables: [start.executable],
    };
    const restored = applySampleDayEdits(hydrated, storage);
    expect(
      restored.executables[0].slots.find((slot) => slot.time === "07:00")
        ?.scriptId
    ).toBeUndefined();
    expect(
      restored.executables[0].slots.find((slot) => slot.time === "08:00")
        ?.scriptId
    ).toBeTruthy();
  });

  it("reset sample day restores the default plan and clears saved edits", () => {
    const storage = memoryStorage();
    const start = sampleDayStart(new Date(2026, 10, 5, 9));
    persistTodayExecutable(editedDay(start.executable), storage);

    const seeded: ScriptLabState = {
      ...emptyState,
      profile: start.profile,
      scripts: start.scripts,
      executables: [editedDay(start.executable)],
    };
    const restored = restoreDefaultSampleDay(seeded, new Date(2026, 10, 5, 9));
    const next = reducer(seeded, {
      type: "resetSampleDay",
      scripts: restored.scripts,
      executable: restored.executable,
    });
    clearSampleDayEdits(storage);

    const at = (time: string) =>
      next.executables[0].slots.find((slot) => slot.time === time);
    const titleAt = (time: string) =>
      next.scripts.find((script) => script.id === at(time)?.scriptId)?.title;

    expect(titleAt("07:00")).toBe("Morning Breathwork");
    expect(titleAt("08:00")).toBe("Deep Read");
    expect(titleAt("21:00")).toBe("Evening Reflection");
    expect(loadSampleDayEdits(storage)).toBeNull();
    expect(RESET_SAMPLE_DAY_LABEL).toBe("Reset sample day");
  });

  it("ignores corrupt saved edit payloads", () => {
    const storage = memoryStorage({
      [SAMPLE_DAY_EDITS_KEY]: "{not-json",
    });
    expect(loadSampleDayEdits(storage)).toBeNull();
    saveSampleDayEdits(
      {
        date: "2026-11-05",
        executable: {
          id: "day-1",
          date: "2026-11-05",
          slots: [{ time: "07:00" }],
          status: "draft",
        },
      },
      storage
    );
    expect(loadSampleDayEdits(storage)?.executable.id).toBe("day-1");
  });
});
