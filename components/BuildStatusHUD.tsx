"use client";

import Link from "next/link";
import { useScriptLab } from "@/lib/ScriptLabProvider";
import XPBar from "./XPBar";
import { greetingFor, isOnLocalDay, todayStr } from "@/lib/dates";
import { priorDayFocus } from "@/lib/reflection";

export default function BuildStatusHUD() {
  const { state } = useScriptLab();
  const today = todayStr();
  const todaysExe = state.executables.find((e) => e.date === today);
  const status = todaysExe?.status ?? "draft";

  const bugs = state.scripts.filter((s) => s.type === "bug").length;
  const viruses = state.scripts.filter((s) => s.type === "virus").length;
  const updates = state.scripts.filter((s) => s.type === "update").length;
  const baseline = state.scripts.filter((s) => s.type === "baseline").length;

  // Calculate execution fidelity for today
  const plannedScriptIds = todaysExe?.slots
    ? Array.from(
        new Set(
          todaysExe.slots
            .filter((s) => s.scriptId)
            .map((s) => s.scriptId as string)
        )
      )
    : [];

  const completedTodayScriptIds = state.scripts
    .filter((script) => {
      const todayRuns = script.runs.filter(
        (run) =>
          run.completed &&
          isOnLocalDay(run.at, today)
      );
      return todayRuns.length > 0;
    })
    .map((s) => s.id);

  const executionFidelity =
    plannedScriptIds.length > 0
      ? Math.round(
          (completedTodayScriptIds.filter((id) =>
            plannedScriptIds.includes(id)
          ).length /
            plannedScriptIds.length) *
            100
        )
      : 0;

  const statusColor =
    status === "complete"
      ? "text-matrix"
      : status === "in-progress"
      ? "text-ink"
      : "text-muted";

  const wakeUps = state.profile?.wakeUps ?? [];
  const yesterdayFocus = priorDayFocus(state.executables, today);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div>
        <div className="text-xs text-muted uppercase tracking-[0.4em]">
          {greetingFor()}, {state.profile?.name?.trim() || "developer"}.
        </div>
        <h1 className="text-3xl text-matrix crt-text font-bold">
          /dev/self · build status
        </h1>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div className="panel p-5">
          <div className="text-xs text-muted mb-1">today's build status</div>
          <div className={`text-2xl font-bold ${statusColor} capitalize`}>
            {status === "complete" ? "✓ Shipped" : status}
          </div>
          <div className="text-xs text-muted mt-2">{today}</div>
          {status === "in-progress" && plannedScriptIds.length > 0 && (
            <div className="mt-3">
              <div className="text-xs text-muted mb-1">Ran so far</div>
              <div className="flex items-baseline gap-2">
                <div className="text-xl font-bold text-ink">
                  {executionFidelity}%
                </div>
                <div className="text-xs text-muted">
                  {completedTodayScriptIds.filter((id) => plannedScriptIds.includes(id)).length}/{plannedScriptIds.length} scripts
                </div>
              </div>
            </div>
          )}
          {status === "complete" && todaysExe?.reflection && (
            <div className="mt-3 text-xs text-matrix">
              ✓ Daily reflection logged
            </div>
          )}
          {yesterdayFocus && (
            <div className="mt-3 text-sm text-ink/90">
              <div className="text-xs text-muted mb-1">yesterday&apos;s focus</div>
              {yesterdayFocus}
            </div>
          )}
          <Link href="/day" className="btn btn-primary mt-4 w-full min-h-11 inline-flex items-center justify-center text-center">
            {status === "draft" && "📝 Plan Today"}
            {status === "in-progress" && "🎯 Continue Building"}
            {status === "complete" && "👁 View Build"}
          </Link>
        </div>
        <div className="panel p-5">
          <div className="text-xs text-muted mb-1">level</div>
          <XPBar xp={state.xp} />
          <div className="mt-4 text-sm">
            🌱 <span className="text-matrix">{state.streak}</span> {state.streak === 1 ? "day" : "days"} showed up
          </div>
        </div>
        <div className="panel p-5">
          <div className="text-xs text-muted mb-2">scripts</div>
          <ul className="space-y-1 text-sm">
            <li className="flex justify-between">
              <span>[OS] baseline</span>
              <span className="text-matrix">{baseline}</span>
            </li>
            <li className="flex justify-between">
              <span>[UPD] updates</span>
              <span className="text-cyan-300">{updates}</span>
            </li>
            <li className="flex justify-between">
              <span>[BUG] bugs</span>
              <span className="text-amber-bug">{bugs}</span>
            </li>
            <li className="flex justify-between">
              <span>[VIR] viruses</span>
              <span className="text-virus">{viruses}</span>
            </li>
          </ul>
        </div>
      </div>

      {wakeUps.length > 0 && (
        <div className="panel p-5">
          <div className="flex justify-between items-baseline mb-3">
            <div className="text-xs text-muted uppercase tracking-widest">
              // wake-up statements
            </div>
            <Link
              href="/profile"
              className="inline-flex items-center min-h-11 text-xs text-matrix hover:crt-text"
            >
              edit →
            </Link>
          </div>
          <ul className="space-y-2">
            {wakeUps.map((w) => (
              <li key={w.id} className="text-sm text-ink/90">
                <span className="text-matrix mr-2">&gt;</span>
                {w.text}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-4">
        <Link href="/library" className="panel p-5 min-h-11 block hover:shadow-glow-sm">
          <div className="text-matrix font-bold">Library →</div>
          <div className="text-xs text-muted mt-1">
            Edit, create, branch .gss files.
          </div>
        </Link>
        <Link href="/day" className="panel p-5 min-h-11 block hover:shadow-glow-sm">
          <div className="text-matrix font-bold">Day Builder →</div>
          <div className="text-xs text-muted mt-1">
            Schedule today's executable.
          </div>
        </Link>
        <Link href="/tester" className="panel p-5 min-h-11 block hover:shadow-glow-sm">
          <div className="text-matrix font-bold">Script Tester →</div>
          <div className="text-xs text-muted mt-1">
            Run a script in a Pomodoro window.
          </div>
        </Link>
      </div>

      {state.achievements.length > 0 && (
        <div className="panel p-5">
          <div className="text-xs text-muted uppercase tracking-widest mb-3">
            // achievements
          </div>
          <div className="flex flex-wrap gap-2">
            {state.achievements.map((a) => (
              <div
                key={a.id}
                className="tag !text-matrix !border-matrix/60"
                title={a.description}
              >
                ★ {a.title}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
