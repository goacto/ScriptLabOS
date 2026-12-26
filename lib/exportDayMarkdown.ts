import type { CopyTodayScriptInput } from "./copyTodayScript";

export const EXPORT_DAY_MD_LABEL = "Export day (.md)";
export const EXPORTED_DAY_MD_TOAST = "Exported today's script";

export type ExportDayMarkdownInput = CopyTodayScriptInput;

export function exportDayMarkdownFilename(date: string): string {
  return `scriptlabos-day-${date}.md`;
}

function escapeMarkdownText(value: string): string {
  return value.replace(/\r\n/g, "\n").trim();
}

/** Clean Markdown listing of today's planned script, ready to download. */
export function formatDayMarkdown(input: ExportDayMarkdownInput): string {
  const scriptById = new Map(input.scripts.map((script) => [script.id, script]));
  const pkgById = new Map(input.packages.map((pkg) => [pkg.id, pkg]));
  const lines = [`# ScriptLabOS day ${input.date}`, ""];
  const slots = input.executable?.slots ?? [];
  let placed = 0;

  for (const slot of slots) {
    if (slot.scriptId) {
      const script = scriptById.get(slot.scriptId);
      if (!script) continue;
      placed += 1;
      lines.push(`## ${slot.time} ${escapeMarkdownText(script.title)}`);
      lines.push("");
      lines.push(`- Duration: ${script.durationMin}m`);
      if (script.intent.trim()) {
        lines.push(`- Intent: ${escapeMarkdownText(script.intent)}`);
      }
      if (script.steps.length > 0) {
        lines.push("- Steps:");
        for (const step of script.steps) {
          const text = escapeMarkdownText(step);
          if (text) lines.push(`  - ${text}`);
        }
      }
      lines.push("");
      continue;
    }
    if (slot.packageId) {
      const pkg = pkgById.get(slot.packageId);
      if (!pkg) continue;
      placed += 1;
      lines.push(`## ${slot.time} ${escapeMarkdownText(pkg.title)}`);
      lines.push("");
      const nested = pkg.scriptIds
        .map((id) => scriptById.get(id))
        .filter((script): script is NonNullable<typeof script> => Boolean(script));
      if (nested.length === 0) {
        lines.push("- Package");
      } else {
        lines.push("- Scripts:");
        for (const script of nested) {
          lines.push(
            `  - ${escapeMarkdownText(script.title)} (${script.durationMin}m)`
          );
        }
      }
      lines.push("");
    }
  }

  if (placed === 0) {
    lines.push("No scripts planned yet.");
    lines.push("");
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

export type DownloadLike = (filename: string, contents: string) => void;

function browserDownload(filename: string, contents: string): void {
  if (typeof document === "undefined") return;
  const blob = new Blob([contents], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/** Format today's script and trigger a one-click Markdown download. */
export function downloadDayMarkdown(
  input: ExportDayMarkdownInput,
  download: DownloadLike = browserDownload
): { filename: string; markdown: string } {
  const markdown = formatDayMarkdown(input);
  const filename = exportDayMarkdownFilename(input.date);
  download(filename, markdown);
  return { filename, markdown };
}
