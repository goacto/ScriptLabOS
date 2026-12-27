import type { Dispatch } from "react";
import type { Action } from "./reducer";
import type { ScriptLabState } from "./types";
import { persistTodayExecutable } from "./sampleDayEdits";
import { applyEndDayRoll, type EndDayRollResult } from "./endDayRoll";
import { quickAddTask, type QuickAddResult } from "./quickAddTask";
import { downloadDayMarkdown } from "./exportDayMarkdown";
import { todayStr } from "./dates";

export function commitEndDayRoll(
  state: ScriptLabState,
  dispatch: Dispatch<Action>,
  today: string = todayStr()
): EndDayRollResult {
  const result = applyEndDayRoll(state, today);
  dispatch({ type: "upsertExecutable", exe: result.today });
  dispatch({ type: "upsertExecutable", exe: result.tomorrow });
  persistTodayExecutable(result.today);
  return result;
}

export function commitQuickAddTask(
  title: string,
  state: ScriptLabState,
  dispatch: Dispatch<Action>,
  today: string = todayStr()
): QuickAddResult | null {
  const result = quickAddTask(title, state, today);
  if (!result) return null;
  dispatch({ type: "addScript", script: result.script });
  if (result.placed) {
    dispatch({ type: "upsertExecutable", exe: result.executable });
    persistTodayExecutable(result.executable);
  }
  return result;
}

export function exportTodayMarkdown(state: ScriptLabState, today: string = todayStr()) {
  const executable = state.executables.find((exe) => exe.date === today);
  return downloadDayMarkdown({
    date: today,
    executable,
    scripts: state.scripts,
    packages: state.packages,
  });
}
