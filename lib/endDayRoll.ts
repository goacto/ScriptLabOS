import type {
  Executable,
  ExecutableSlot,
  GssFile,
  Package,
  ScriptLabState,
} from "./types";
import { isOnLocalDay, shiftDate } from "./dates";
import { uid } from "./gss";
import { hourLabel } from "./onboarding";

export const END_DAY_ROLL_LABEL = "End Day and Roll Unfinished";
export const END_DAY_ROLL_TOAST = "Rolled unfinished items into tomorrow";
export const END_DAY_ROLL_NONE_TOAST = "No unfinished items to roll";
export const END_DAY_ROLL_FULL_TOAST =
  "Kept unfinished items on today because tomorrow is full";

/** Same window Day Builder renders: 05:00–22:00. */
const DAY_START_HOUR = 5;
const DAY_SLOT_COUNT = 18;

export type EndDayRollResult = {
  today: Executable;
  tomorrow: Executable;
  completedCount: number;
  rolledCount: number;
  keptOnToday: number;
  toast: string;
};

export function daySlotTimes(): string[] {
  return Array.from({ length: DAY_SLOT_COUNT }, (_, index) =>
    hourLabel(DAY_START_HOUR + index)
  );
}

export function emptyDayExecutable(date: string, id: string = uid()): Executable {
  return {
    id,
    date,
    slots: daySlotTimes().map((time) => ({ time })),
    status: "draft",
  };
}

function cloneExecutable(exe: Executable): Executable {
  return {
    ...exe,
    slots: exe.slots.map((slot) => ({ ...slot })),
    completedScriptIds: exe.completedScriptIds
      ? [...exe.completedScriptIds]
      : undefined,
    reflection: exe.reflection ? { ...exe.reflection } : undefined,
  };
}

function ensureDay(exe: Executable | undefined, date: string): Executable {
  if (!exe) return emptyDayExecutable(date);
  const next = cloneExecutable(exe);
  if (next.slots.length === 0) {
    next.slots = daySlotTimes().map((time) => ({ time }));
  }
  return next;
}

function slotKey(slot: ExecutableSlot): string | null {
  if (slot.scriptId) return `script:${slot.scriptId}`;
  if (slot.packageId) return `package:${slot.packageId}`;
  return null;
}

function occupied(slot: ExecutableSlot): boolean {
  return Boolean(slot.scriptId || slot.packageId);
}

/** Script ids completed on this local day, including ids already stored on the executable. */
export function completedIdsForDay(
  scripts: GssFile[],
  date: string,
  executable?: Executable
): Set<string> {
  const ids = new Set(executable?.completedScriptIds ?? []);
  for (const script of scripts) {
    const ran = script.runs.some(
      (run) => run.completed && isOnLocalDay(run.at, date)
    );
    if (ran) ids.add(script.id);
  }
  return ids;
}

function packageScriptIds(
  packageId: string,
  packages: Package[]
): string[] {
  return packages.find((pkg) => pkg.id === packageId)?.scriptIds ?? [];
}

/** A slot is complete when its script ran, or every nested package script ran. */
export function isSlotComplete(
  slot: ExecutableSlot,
  completedIds: Set<string>,
  packages: Package[]
): boolean {
  if (slot.scriptId) return completedIds.has(slot.scriptId);
  if (slot.packageId) {
    const nested = packageScriptIds(slot.packageId, packages);
    return nested.length > 0 && nested.every((id) => completedIds.has(id));
  }
  return false;
}

function alreadyOnDay(exe: Executable, incoming: ExecutableSlot): boolean {
  const key = slotKey(incoming);
  if (!key) return false;
  return exe.slots.some((slot) => slotKey(slot) === key);
}

/**
 * Place an unfinished slot on tomorrow.
 * Prefer the same clock time, then the first empty hour.
 * Returns false only when tomorrow has no free hour.
 */
export function placeUnfinishedSlot(
  tomorrow: Executable,
  incoming: ExecutableSlot
): boolean {
  if (alreadyOnDay(tomorrow, incoming)) return true;

  const sameTime = tomorrow.slots.findIndex(
    (slot) => slot.time === incoming.time && !occupied(slot)
  );
  if (sameTime >= 0) {
    tomorrow.slots[sameTime] = {
      time: tomorrow.slots[sameTime].time,
      scriptId: incoming.scriptId,
      packageId: incoming.packageId,
    };
    return true;
  }

  const empty = tomorrow.slots.findIndex((slot) => !occupied(slot));
  if (empty >= 0) {
    tomorrow.slots[empty] = {
      time: tomorrow.slots[empty].time,
      scriptId: incoming.scriptId,
      packageId: incoming.packageId,
    };
    return true;
  }

  return false;
}

function toastFor(result: {
  rolledCount: number;
  keptOnToday: number;
}): string {
  if (result.keptOnToday > 0 && result.rolledCount === 0) {
    return END_DAY_ROLL_FULL_TOAST;
  }
  if (result.rolledCount === 0) return END_DAY_ROLL_NONE_TOAST;
  return END_DAY_ROLL_TOAST;
}

/**
 * Archive completed items on today and move unfinished planned items to tomorrow.
 * Scripts stay in the library. Nothing is deleted.
 */
export function rollUnfinishedDay(input: {
  today: string;
  executables: Executable[];
  scripts: GssFile[];
  packages: Package[];
}): EndDayRollResult {
  const tomorrowDate = shiftDate(input.today, 1);
  const today = ensureDay(
    input.executables.find((exe) => exe.date === input.today),
    input.today
  );
  const tomorrow = ensureDay(
    input.executables.find((exe) => exe.date === tomorrowDate),
    tomorrowDate
  );

  const completedIds = completedIdsForDay(input.scripts, input.today, today);
  const plannedCompleted: string[] = [];
  let completedCount = 0;
  let rolledCount = 0;
  let keptOnToday = 0;

  const nextTodaySlots = today.slots.map((slot) => {
    if (!occupied(slot)) return { time: slot.time };

    if (isSlotComplete(slot, completedIds, input.packages)) {
      completedCount += 1;
      if (slot.scriptId) plannedCompleted.push(slot.scriptId);
      if (slot.packageId) {
        for (const id of packageScriptIds(slot.packageId, input.packages)) {
          if (completedIds.has(id)) plannedCompleted.push(id);
        }
      }
      return { ...slot };
    }

    const placed = placeUnfinishedSlot(tomorrow, slot);
    if (placed) {
      rolledCount += 1;
      return { time: slot.time };
    }

    keptOnToday += 1;
    return { ...slot };
  });

  const archivedToday: Executable = {
    ...today,
    slots: nextTodaySlots,
    completedScriptIds: Array.from(new Set(plannedCompleted)),
  };

  return {
    today: archivedToday,
    tomorrow,
    completedCount,
    rolledCount,
    keptOnToday,
    toast: toastFor({ rolledCount, keptOnToday }),
  };
}

export function applyEndDayRoll(
  state: ScriptLabState,
  today: string
): EndDayRollResult {
  return rollUnfinishedDay({
    today,
    executables: state.executables,
    scripts: state.scripts,
    packages: state.packages,
  });
}
