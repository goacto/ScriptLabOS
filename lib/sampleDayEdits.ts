import type { Executable, GssFile, ScriptLabState } from "./types";
import { todayStr } from "./dates";
import { buildSampleExecutable, buildSeedScripts } from "./onboarding";

/** Dedicated key so sample-day edits survive reloads even if the main blob lags. */
export const SAMPLE_DAY_EDITS_KEY = "scriptlab:sample-day-edits";

export const RESET_SAMPLE_DAY_LABEL = "Reset sample day";

export type SampleDayEdits = {
  date: string;
  executable: Executable;
};

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

function browserStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  return window.localStorage;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function isExecutable(value: unknown): value is Executable {
  if (!isRecord(value)) return false;
  if (typeof value.id !== "string" || typeof value.date !== "string") return false;
  if (!Array.isArray(value.slots)) return false;
  return value.slots.every(
    (slot) => isRecord(slot) && typeof slot.time === "string"
  );
}

export function parseSampleDayEdits(raw: string | null): SampleDayEdits | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || typeof parsed.date !== "string") return null;
    if (!isExecutable(parsed.executable)) return null;
    if (parsed.executable.date !== parsed.date) return null;
    return { date: parsed.date, executable: parsed.executable };
  } catch {
    return null;
  }
}

export function loadSampleDayEdits(
  storage: StorageLike | null = browserStorage()
): SampleDayEdits | null {
  if (!storage) return null;
  try {
    return parseSampleDayEdits(storage.getItem(SAMPLE_DAY_EDITS_KEY));
  } catch {
    return null;
  }
}

export function saveSampleDayEdits(
  edits: SampleDayEdits,
  storage: StorageLike | null = browserStorage()
): void {
  if (!storage) return;
  storage.setItem(SAMPLE_DAY_EDITS_KEY, JSON.stringify(edits));
}

export function clearSampleDayEdits(
  storage: StorageLike | null = browserStorage()
): void {
  if (!storage) return;
  storage.removeItem(SAMPLE_DAY_EDITS_KEY);
}

/** Overlay saved sample-day edits onto loaded state for the matching date. */
export function applySampleDayEdits(
  state: ScriptLabState,
  storage: StorageLike | null = browserStorage()
): ScriptLabState {
  const edits = loadSampleDayEdits(storage);
  if (!edits) return state;
  const exists = state.executables.some((exe) => exe.date === edits.date);
  return {
    ...state,
    executables: exists
      ? state.executables.map((exe) =>
          exe.date === edits.date ? edits.executable : exe
        )
      : [...state.executables, edits.executable],
  };
}

export function persistTodayExecutable(
  executable: Executable,
  storage: StorageLike | null = browserStorage()
): void {
  saveSampleDayEdits({ date: executable.date, executable }, storage);
}

/** Seed any missing starter scripts, then rebuild today's default sample day. */
export function restoreDefaultSampleDay(
  state: ScriptLabState,
  now: Date = new Date()
): { scripts: GssFile[]; executable: Executable } {
  const owned = new Set(state.scripts.map((script) => script.title));
  const missing = buildSeedScripts().filter((script) => !owned.has(script.title));
  const scripts = [...state.scripts, ...missing];
  const today = todayStr(now);
  const existing = state.executables.find((exe) => exe.date === today);
  const executable = buildSampleExecutable(
    scripts,
    today,
    existing?.id
  );
  return { scripts, executable };
}
