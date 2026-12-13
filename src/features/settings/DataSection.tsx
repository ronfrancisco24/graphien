import { useState } from "react";
import { exportBackup, restoreBackup, validateBackup, BackupError } from "../../data/repos/backup";
import { getRevision, listPieces } from "../../data/repos/pieces";
import { getMode } from "../../content/modes";
import { pieceFileName, pieceToMarkdown } from "../../lib/markdown";
import { localDateKey } from "../../lib/dates";
import { openTextFile, saveFilesToFolder, saveTextFile } from "../../platform/files";
import { isTauri } from "../../platform";
import { Button } from "../../components/ui";
import { useSetting } from "./useSetting";

const JSON_FILTER = [{ name: "Graphien backup", extensions: ["json"] }];

export function DataSection() {
  const [lastBackup, setLastBackup] = useSetting("data.lastBackupAt");
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [now] = useState(() => Date.now());

  async function run(action: () => Promise<string | null>) {
    setMessage(null);
    try {
      const text = await action();
      if (text) setMessage({ text });
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : String(err), error: true });
    }
  }

  const backup = () =>
    run(async () => {
      const data = await exportBackup();
      const saved = await saveTextFile(
        `graphien-backup-${localDateKey(new Date())}.json`,
        JSON.stringify(data, null, 2),
        JSON_FILTER,
      );
      if (!saved) return null;
      setLastBackup(data.exportedAt);
      return "Backup saved.";
    });

  const restore = () =>
    run(async () => {
      const text = await openTextFile(JSON_FILTER);
      if (text === null) return null;
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new BackupError("That file isn't valid JSON.");
      }
      const b = validateBackup(parsed);
      const when = new Date(b.exportedAt).toLocaleString();
      if (
        !window.confirm(
          `Replace everything in Graphien with the backup from ${when}? Your current library will be lost unless you've backed it up.`,
        )
      ) {
        return null;
      }
      const { pieces } = await restoreBackup(b);
      return `Restored ${pieces} piece${pieces === 1 ? "" : "s"}.`;
    });

  const exportMarkdown = () =>
    run(async () => {
      const pieces = await listPieces();
      if (pieces.length === 0) return "Nothing to export yet.";
      const files = await Promise.all(
        pieces.map(async (p) => {
          const rev = p.currentRevisionId ? await getRevision(p.currentRevisionId) : null;
          const name = getMode(p.modeId)?.name ?? p.modeId;
          return { name: pieceFileName(p), content: pieceToMarkdown(p, rev?.body ?? "", name) };
        }),
      );
      // Same-day pieces with the same title would collide.
      const seen = new Map<string, number>();
      for (const f of files) {
        const n = (seen.get(f.name) ?? 0) + 1;
        seen.set(f.name, n);
        if (n > 1) f.name = f.name.replace(/\.md$/, `-${n}.md`);
      }
      const folder = `graphien-${localDateKey(new Date())}`;
      if (isTauri()) {
        const dir = await saveFilesToFolder(folder, files);
        return dir ? `Exported ${files.length} pieces to ${dir}` : null;
      }
      // Browser: one combined file.
      const combined = files.map((f) => f.content).join("\n\n");
      return (await saveTextFile(`${folder}.md`, combined, [
        { name: "Markdown", extensions: ["md"] },
      ]))
        ? `Exported ${files.length} pieces.`
        : null;
    });

  const daysSince = lastBackup ? Math.floor((now - Date.parse(lastBackup)) / 86_400_000) : null;

  return (
    <>
      <p className="mb-3 text-sm text-stone-600 dark:text-stone-400" data-testid="last-backup">
        {daysSince === null
          ? "You haven't made a backup yet."
          : `Last backup: ${new Date(lastBackup).toLocaleDateString()}${daysSince >= 30 ? ` (${daysSince} days ago, time for a new one)` : ""}`}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void backup()}>Export backup (JSON)</Button>
        <Button onClick={() => void restore()}>Restore from backup…</Button>
        <Button onClick={() => void exportMarkdown()}>Export library as Markdown</Button>
      </div>
      {message && (
        <p
          role="status"
          className={`mt-3 text-sm ${message.error ? "text-red-600" : "text-stone-600"}`}
        >
          {message.text}
        </p>
      )}
    </>
  );
}
