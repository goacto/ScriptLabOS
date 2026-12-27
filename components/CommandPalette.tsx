"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useScriptLab } from "@/lib/ScriptLabProvider";
import { makeGss } from "@/lib/gss";
import { todayStr } from "@/lib/dates";
import { exportState, resetState } from "@/lib/storage";
import {
  END_DAY_ROLL_LABEL,
} from "@/lib/endDayRoll";
import {
  EXPORT_DAY_MD_LABEL,
  EXPORTED_DAY_MD_TOAST,
} from "@/lib/exportDayMarkdown";
import {
  QUICK_ADD_LABEL,
} from "@/lib/quickAddTask";
import {
  commitEndDayRoll,
  commitQuickAddTask,
  exportTodayMarkdown,
} from "@/lib/applyDayActions";
import type { GssType } from "@/lib/types";

interface Cmd {
  id: string;
  label: string;
  hint?: string;
  run: () => void;
}

export default function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const { state, dispatch } = useScriptLab();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
        setQuery("");
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpen = () => {
      setOpen(true);
      setQuery("");
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("scriptlab:open-command-palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scriptlab:open-command-palette", onOpen);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const newScript = (type: GssType) => {
    const script = makeGss({
      title: `new ${type}`,
      type,
      durationMin: type === "bug" || type === "virus" ? 0 : 25,
    });
    dispatch({ type: "addScript", script });
    router.push("/library");
  };

  const runQuickAdd = (title: string) => {
    const result = commitQuickAddTask(title, state, dispatch);
    if (result) setToast(result.toast);
  };

  const runExportDay = () => {
    exportTodayMarkdown(state);
    setToast(EXPORTED_DAY_MD_TOAST);
  };

  const runEndDay = () => {
    const result = commitEndDayRoll(state, dispatch);
    setToast(result.toast);
  };

  const cmds: Cmd[] = useMemo(() => {
    const base: Cmd[] = [
      {
        id: "quick-add",
        label: QUICK_ADD_LABEL,
        hint: "today",
        run: () => {
          const title = query.trim() || "New task";
          runQuickAdd(title);
        },
      },
      {
        id: "export-day-md",
        label: EXPORT_DAY_MD_LABEL,
        hint: "download",
        run: runExportDay,
      },
      {
        id: "end-day-roll",
        label: END_DAY_ROLL_LABEL,
        hint: "tomorrow",
        run: runEndDay,
      },
      { id: "go-hud", label: "Go to HUD", hint: "/dashboard", run: () => router.push("/dashboard") },
      { id: "go-library", label: "Go to Library", hint: "/library", run: () => router.push("/library") },
      { id: "go-packages", label: "Go to Packages", hint: "/packages", run: () => router.push("/packages") },
      { id: "go-day", label: "Go to Day Builder", hint: "/day", run: () => router.push("/day") },
      { id: "go-tester", label: "Go to Script Tester", hint: "/tester", run: () => router.push("/tester") },
      { id: "go-analytics", label: "Go to Analytics", hint: "/analytics", run: () => router.push("/analytics") },
      { id: "go-history", label: "Go to History (commit log)", hint: "/history", run: () => router.push("/history") },
      { id: "go-profile", label: "Edit profile (wake-ups, values, goals)", hint: "/profile", run: () => router.push("/profile") },
      { id: "go-settings", label: "Go to Settings", hint: "/settings", run: () => router.push("/settings") },
      { id: "new-baseline", label: "New baseline .gss", hint: "[OS]", run: () => newScript("baseline") },
      { id: "new-update", label: "New update .gss", hint: "[UPD]", run: () => newScript("update") },
      { id: "new-upgrade", label: "New upgrade .gss", hint: "[UP+]", run: () => newScript("upgrade") },
      { id: "new-bug", label: "New bug to notice", hint: "[BUG]", run: () => newScript("bug") },
      { id: "new-virus", label: "New virus to overwrite", hint: "[VIR]", run: () => newScript("virus") },
      {
        id: "go-to-day-builder",
        label: "Go to Day Builder (plan/complete)",
        hint: "/day",
        run: () => {
          router.push("/day");
        },
      },
      {
        id: "export",
        label: "Export state as JSON",
        hint: "download",
        run: () => {
          const blob = new Blob([exportState(state)], {
            type: "application/json",
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `scriptlabos-${todayStr()}.json`;
          a.click();
          URL.revokeObjectURL(url);
        },
      },
      {
        id: "reset",
        label: "Reset all data",
        hint: "danger",
        run: () => {
          if (confirm("Wipe profile, scripts, packages, and progress?")) {
            resetState();
            dispatch({ type: "reset" });
            router.push("/");
          }
        },
      },
    ];
    (state.scripts ?? []).forEach((s) => {
      base.push({
        id: `run-${s.id}`,
        label: `Run "${s.title}"`,
        hint: `${s.durationMin}m · tester`,
        run: () => router.push(`/tester?id=${encodeURIComponent(s.id)}`),
      });
    });
    return base;
    // run helpers close over latest state; query is applied when filtering.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, state, dispatch, query]);

  const q = query.trim().toLowerCase();
  const typedAdd: Cmd | null = query.trim()
    ? {
        id: "quick-add-typed",
        label: `Add "${query.trim()}"`,
        hint: "quick add",
        run: () => runQuickAdd(query.trim()),
      }
    : null;
  const matched = q
    ? cmds.filter(
        (c) =>
          c.label.toLowerCase().includes(q) ||
          c.hint?.toLowerCase().includes(q)
      )
    : cmds;
  const filtered =
    q && matched.length === 0 && typedAdd ? [typedAdd] : matched;

  return (
    <>
      {(pathname === "/" || pathname === "/onboard") && (
        <button
          type="button"
          data-testid="command-palette-open"
          aria-label="Open command palette"
          className="lg:hidden fixed bottom-4 left-4 z-40 btn min-h-11 min-w-11 px-3 shadow-glow"
          onClick={() => {
            setOpen(true);
            setQuery("");
          }}
        >
          Cmd K
        </button>
      )}
      {toast && !open && (
        <div
          role="status"
          data-testid="palette-toast"
          className="fixed bottom-20 left-4 z-40 panel px-3 py-2 text-xs text-matrix max-w-[min(90vw,20rem)]"
        >
          {toast}
        </div>
      )}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-24 bg-bg/80 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            data-testid="command-palette"
            className="panel w-full max-w-xl shadow-glow border-matrix"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b border-matrix/20 p-3">
              <input
                autoFocus
                data-testid="command-palette-input"
                placeholder="Add a task or type a command"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filtered[0]) {
                    filtered[0].run();
                    setOpen(false);
                  }
                }}
                className="!border-0 !bg-transparent !p-0 text-matrix text-base min-h-11"
              />
            </div>
            <ul className="max-h-[50vh] overflow-y-auto">
              {filtered.length === 0 && (
                <li className="px-4 py-3 text-muted text-sm italic min-h-11">
                  no commands match
                </li>
              )}
              {filtered.slice(0, 30).map((c, i) => (
                <li key={c.id}>
                  <button
                    type="button"
                    data-testid={`palette-cmd-${c.id}`}
                    onClick={() => {
                      c.run();
                      setOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2 min-h-11 text-sm flex justify-between items-center hover:bg-matrix/10 ${
                      i === 0 ? "bg-matrix/5" : ""
                    }`}
                  >
                    <span className="text-ink">{c.label}</span>
                    {c.hint && (
                      <span className="text-xs text-muted">{c.hint}</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
            <div className="border-t border-matrix/20 px-3 py-2 text-[10px] text-muted flex justify-between">
              <span>Enter run · Esc close</span>
              <span>Cmd K toggle</span>
            </div>
            {toast && (
              <div
                role="status"
                data-testid="palette-toast"
                className="px-3 pb-2 text-xs text-matrix"
              >
                {toast}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
