"use client";

import { useEffect, useState } from "react";
import { useScriptLab } from "@/lib/ScriptLabProvider";
import { todayStr } from "@/lib/dates";
import {
  COPY_TODAY_SCRIPT_LABEL,
  COPIED_TODAY_SCRIPT_TOAST,
  copyTodayScript,
} from "@/lib/copyTodayScript";
import {
  EXPORT_DAY_MD_LABEL,
  EXPORTED_DAY_MD_TOAST,
  downloadDayMarkdown,
} from "@/lib/exportDayMarkdown";
import {
  RESET_SAMPLE_DAY_LABEL,
  clearSampleDayEdits,
  restoreDefaultSampleDay,
} from "@/lib/sampleDayEdits";
import { END_DAY_ROLL_LABEL } from "@/lib/endDayRoll";
import { commitEndDayRoll } from "@/lib/applyDayActions";

export default function ReturnLoopActions() {
  const { state, dispatch } = useScriptLab();
  const today = todayStr();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const todaysExe = state.executables.find((exe) => exe.date === today);
  const todayInput = {
    date: today,
    executable: todaysExe,
    scripts: state.scripts,
    packages: state.packages,
  };

  const onCopy = async () => {
    const ok = await copyTodayScript(todayInput);
    if (ok) setToast(COPIED_TODAY_SCRIPT_TOAST);
  };

  const onExport = () => {
    downloadDayMarkdown(todayInput);
    setToast(EXPORTED_DAY_MD_TOAST);
  };

  const onReset = () => {
    const restored = restoreDefaultSampleDay(state);
    dispatch({
      type: "resetSampleDay",
      scripts: restored.scripts,
      executable: restored.executable,
    });
    clearSampleDayEdits();
  };

  const onEndDay = () => {
    const result = commitEndDayRoll(state, dispatch, today);
    setToast(result.toast);
  };

  return (
    <div
      className="flex flex-wrap items-center gap-2 max-w-full"
      data-testid="return-loop-actions"
    >
      <button
        type="button"
        data-testid="copy-today-script"
        className="btn min-h-11 max-w-full whitespace-normal"
        onClick={() => {
          void onCopy();
        }}
      >
        {COPY_TODAY_SCRIPT_LABEL}
      </button>
      <button
        type="button"
        data-testid="export-day-md"
        className="btn min-h-11 max-w-full whitespace-normal"
        onClick={onExport}
      >
        {EXPORT_DAY_MD_LABEL}
      </button>
      <button
        type="button"
        data-testid="end-day-roll"
        className="btn min-h-11 max-w-full whitespace-normal"
        onClick={onEndDay}
      >
        {END_DAY_ROLL_LABEL}
      </button>
      <button
        type="button"
        data-testid="reset-sample-day"
        className="min-h-11 px-3 py-2 text-xs text-muted hover:text-ink/80 transition-colors max-w-full whitespace-normal"
        onClick={onReset}
      >
        {RESET_SAMPLE_DAY_LABEL}
      </button>
      {toast && (
        <div
          role="status"
          data-testid="copy-today-toast"
          className="text-xs text-matrix max-w-full break-words"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
