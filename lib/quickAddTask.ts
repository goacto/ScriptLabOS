import type { Executable, GssFile, ScriptLabState } from "./types";
import { makeGss } from "./gss";
import { emptyDayExecutable } from "./endDayRoll";

export const QUICK_ADD_LABEL = "Quick add task";
export const QUICK_ADD_TOAST = "Added task to today";
export const QUICK_ADD_LIBRARY_TOAST = "Added task to the library";

export type QuickAddResult = {
  script: GssFile;
  executable: Executable;
  placed: boolean;
  toast: string;
};

function occupied(slot: { scriptId?: string; packageId?: string }): boolean {
  return Boolean(slot.scriptId || slot.packageId);
}

/** Create a baseline task and place it on the first empty hour of today. */
export function quickAddTask(
  title: string,
  state: Pick<ScriptLabState, "executables">,
  today: string
): QuickAddResult | null {
  const trimmed = title.trim();
  if (!trimmed) return null;

  const script = makeGss({
    title: trimmed,
    type: "baseline",
    durationMin: 25,
    intent: "Quick add from the command palette",
  });

  const existing = state.executables.find((exe) => exe.date === today);
  const executable: Executable = existing
    ? {
        ...existing,
        slots:
          existing.slots.length > 0
            ? existing.slots.map((slot) => ({ ...slot }))
            : emptyDayExecutable(today, existing.id).slots,
      }
    : emptyDayExecutable(today);

  const emptyIndex = executable.slots.findIndex((slot) => !occupied(slot));
  if (emptyIndex >= 0) {
    executable.slots[emptyIndex] = {
      time: executable.slots[emptyIndex].time,
      scriptId: script.id,
    };
    return {
      script,
      executable,
      placed: true,
      toast: QUICK_ADD_TOAST,
    };
  }

  return {
    script,
    executable,
    placed: false,
    toast: QUICK_ADD_LIBRARY_TOAST,
  };
}
