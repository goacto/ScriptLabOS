import type { Executable, GssFile, Package } from "./types";

export const COPY_TODAY_SCRIPT_LABEL = "Copy today's script";
export const COPIED_TODAY_SCRIPT_TOAST = "Copied today's script";

export type ClipboardLike = {
  writeText(value: string): Promise<void>;
};

export type CopyTodayScriptInput = {
  date: string;
  executable: Executable | undefined;
  scripts: GssFile[];
  packages: Package[];
};

/** Plain-text listing of today's planned script, safe to paste anywhere. */
export function formatTodayScript(input: CopyTodayScriptInput): string {
  const scriptById = new Map(input.scripts.map((script) => [script.id, script]));
  const pkgById = new Map(input.packages.map((pkg) => [pkg.id, pkg]));
  const lines = [`Today's script for ${input.date}`];
  const slots = input.executable?.slots ?? [];
  let placed = 0;
  for (const slot of slots) {
    if (slot.scriptId) {
      const script = scriptById.get(slot.scriptId);
      if (!script) continue;
      lines.push(`${slot.time}  ${script.title} (${script.durationMin}m)`);
      placed += 1;
      continue;
    }
    if (slot.packageId) {
      const pkg = pkgById.get(slot.packageId);
      if (!pkg) continue;
      lines.push(`${slot.time}  ${pkg.title}`);
      placed += 1;
    }
  }
  if (placed === 0) {
    lines.push("No scripts planned yet.");
  }
  return lines.join("\n");
}

function fallbackCopy(text: string): boolean {
  if (typeof document === "undefined") return false;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(area);
  return ok;
}

export async function copyTextToClipboard(
  text: string,
  deps: {
    clipboard?: ClipboardLike | null;
    fallback?: (value: string) => boolean;
  } = {}
): Promise<boolean> {
  const clipboard =
    deps.clipboard === undefined
      ? typeof navigator !== "undefined"
        ? navigator.clipboard
        : null
      : deps.clipboard;
  if (clipboard?.writeText) {
    try {
      await clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the textarea path when the Clipboard API is blocked.
    }
  }
  const fallback = deps.fallback ?? fallbackCopy;
  try {
    return fallback(text);
  } catch {
    return false;
  }
}

export async function copyTodayScript(
  input: CopyTodayScriptInput,
  deps?: {
    clipboard?: ClipboardLike | null;
    fallback?: (value: string) => boolean;
  }
): Promise<boolean> {
  return copyTextToClipboard(formatTodayScript(input), deps);
}
