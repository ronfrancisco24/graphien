import { useEffect, useState } from "react";
import { desktop } from "../../platform/desktop";
import { useShortcutError } from "../desktop/shortcutError";
import { Button, inputClass } from "../../components/ui";
import { useSetting } from "./useSetting";

function ShortcutInput({
  id,
  label,
  settingKey,
}: {
  id: string;
  label: string;
  settingKey: "app.showShortcut" | "app.sessionShortcut";
}) {
  const [saved, setSaved] = useSetting(settingKey);
  const [text, setText] = useState<string | null>(null);
  return (
    <label htmlFor={id} className="mb-2 flex items-center gap-3 text-sm">
      <span className="w-44">{label}</span>
      <input
        id={id}
        className={`${inputClass} w-48 font-mono`}
        value={text ?? saved}
        placeholder="none"
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          if (text !== null) setSaved(text.trim());
          setText(null);
        }}
      />
    </label>
  );
}

export function DesktopSection() {
  const [closeToTray, setCloseToTray] = useSetting("app.closeToTray");
  const [dir, setDir] = useState<string | null>(null);
  const shortcutError = useShortcutError();

  useEffect(() => {
    desktop.dataDir().then(setDir, () => setDir(null));
  }, []);

  return (
    <>
      <label className="mb-4 flex items-center gap-3">
        <input
          type="checkbox"
          checked={closeToTray}
          onChange={(e) => setCloseToTray(e.target.checked)}
        />
        <span>Closing the window keeps Graphien in the tray</span>
      </label>

      <ShortcutInput
        id="showShortcut"
        label="Show Graphien (global)"
        settingKey="app.showShortcut"
      />
      <ShortcutInput
        id="sessionShortcut"
        label="Start a session (global)"
        settingKey="app.sessionShortcut"
      />
      <p className="mb-1 text-sm text-stone-500">
        e.g. Ctrl+Alt+G or Super+Shift+W. Global shortcuts may not work under Wayland; use your
        desktop's own shortcut settings to launch Graphien instead.
      </p>
      {shortcutError && <p className="text-sm text-red-600">{shortcutError}</p>}

      <div className="mt-4 text-sm">
        <div className="mb-1 text-stone-600 dark:text-stone-400">
          Data folder (daily backups of the last 7 days are in backups/)
        </div>
        <div className="flex items-center gap-2">
          <code className="rounded bg-stone-100 px-2 py-1 dark:bg-stone-800">{dir ?? "…"}</code>
          <Button onClick={() => void desktop.openDataDir()}>Open folder</Button>
        </div>
      </div>
    </>
  );
}
