/**
 * Saving and opening files. In the desktop app these use native dialogs and
 * write directly to disk (only to paths the user picks); in a browser they
 * fall back to downloads and a file input.
 */
import { isTauri } from ".";

export interface FileFilter {
  name: string;
  extensions: string[];
}

/** Asks where to save and writes the text. Returns false if cancelled. */
export async function saveTextFile(
  defaultName: string,
  content: string,
  filters: FileFilter[],
): Promise<boolean> {
  if (isTauri()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const { writeTextFile } = await import("@tauri-apps/plugin-fs");
    const path = await save({ defaultPath: defaultName, filters });
    if (!path) return false;
    await writeTextFile(path, content);
    return true;
  }
  const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = defaultName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/** Asks for a file and returns its text, or null if cancelled. */
export async function openTextFile(filters: FileFilter[]): Promise<string | null> {
  if (isTauri()) {
    const { open } = await import("@tauri-apps/plugin-dialog");
    const { readTextFile } = await import("@tauri-apps/plugin-fs");
    const path = await open({ multiple: false, directory: false, filters });
    if (typeof path !== "string") return null;
    return readTextFile(path);
  }
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = filters.flatMap((f) => f.extensions.map((e) => `.${e}`)).join(",");
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      file.text().then(resolve, () => resolve(null));
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}

/** Asks for a folder. Returns its path, or null if cancelled. Desktop only. */
export async function pickFolder(): Promise<string | null> {
  const { open } = await import("@tauri-apps/plugin-dialog");
  const dir = await open({ directory: true, multiple: false });
  return typeof dir === "string" ? dir : null;
}

/**
 * Writes several files into a new folder inside a directory the user picks.
 * Returns the folder path, or null if cancelled. Desktop only.
 */
export async function saveFilesToFolder(
  folderName: string,
  files: { name: string; content: string }[],
): Promise<string | null> {
  if (!isTauri()) throw new Error("Saving a folder needs the desktop app");
  const { open } = await import("@tauri-apps/plugin-dialog");
  const { mkdir, writeTextFile, exists } = await import("@tauri-apps/plugin-fs");
  const parent = await open({ directory: true, recursive: true, multiple: false });
  if (typeof parent !== "string") return null;

  let dir = `${parent}/${folderName}`;
  for (let n = 2; await exists(dir); n++) dir = `${parent}/${folderName}-${n}`;
  await mkdir(dir);
  for (const f of files) await writeTextFile(`${dir}/${f.name}`, f.content);
  return dir;
}
