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
  RESET_SAMPLE_DAY_LABEL,
  clearSampleDayEdits,
  restoreDefaultSampleDay,
} from "@/lib/sampleDayEdits";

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

  const onCopy = async () => {
    const ok = await copyTodayScript({
      date: today,
      executable: todaysExe,
      scripts: state.scripts,
      packages: state.packages,
    });
    if (ok) setToast(COPIED_TODAY_SCRIPT_TOAST);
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

  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="return-loop-actions">
      <button
        type="button"
        data-testid="copy-today-script"
        className="btn min-h-11"
        onClick={() => {
          void onCopy();
        }}
      >
        {COPY_TODAY_SCRIPT_LABEL}
      </button>
      <button
        type="button"
        data-testid="reset-sample-day"
        className="min-h-11 px-3 py-2 text-xs text-muted hover:text-ink/80 transition-colors"
        onClick={onReset}
      >
        {RESET_SAMPLE_DAY_LABEL}
      </button>
      {toast && (
        <div
          role="status"
          data-testid="copy-today-toast"
          className="text-xs text-matrix"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
