import { useEffect, useState } from "react";
import { desktop } from "../../platform/desktop";
import { useShortcutError } from "../desktop/shortcutError";
import { useMirrorStatus } from "../desktop/markdownMirror";
import { pickFolder } from "../../platform/files";
import { Button, inputBase } from "../../components/ui";
import { Updates } from "./Updates";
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
        className={`${inputBase} w-48 font-mono`}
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

function ReminderSettings() {
  const [enabled, setEnabled] = useSetting("reminders.enabled");
  const [time, setTime] = useSetting("reminders.time");
  const [denied, setDenied] = useState(false);
  return (
    <div className="mb-4">
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={enabled}
            onChange={async (e) => {
              const on = e.target.checked;
              if (on && !(await desktop.allowNotifications())) return setDenied(true);
              setDenied(false);
              setEnabled(on);
            }}
          />
          <span>Remind me to write at</span>
        </label>
        <input
          type="time"
          aria-label="Reminder time"
          className={`${inputBase} w-32`}
          value={time}
          disabled={!enabled}
          onChange={(e) => e.target.value && setTime(e.target.value)}
        />
      </div>
      <p className="mt-1 text-sm text-stone-500">
        Only on days you haven't written yet, while Graphien is running or in the tray.
      </p>
      {denied && (
        <p className="text-sm text-red-600">
          Notifications are blocked for Graphien. Allow them in your system settings.
        </p>
      )}
    </div>
  );
}

function MarkdownMirror() {
  const [folder, setFolder] = useSetting("mirror.folder");
  const [, setState] = useSetting("mirror.state");
  const status = useMirrorStatus();
  return (
    <div className="mt-4 text-sm">
      <div className="mb-1 text-stone-600 dark:text-stone-400">
        Markdown mirror: keep a .md copy of every piece in a folder (for git, sync or another
        editor). Graphien's database stays the source of truth; edits to the files aren't read back.
      </div>
      <div className="flex items-center gap-2">
        {folder ? (
          <>
            <code className="rounded bg-stone-100 px-2 py-1 dark:bg-stone-800">{folder}</code>
            <Button
              onClick={() => {
                setFolder("");
                setState({});
              }}
            >
              Stop mirroring
            </Button>
          </>
        ) : (
          <Button
            onClick={async () => {
              const dir = await pickFolder();
              if (!dir) return;
              setState({}); // a new folder gets every piece
              setFolder(dir);
            }}
          >
            Choose folder…
          </Button>
        )}
      </div>
      {folder && status && <p className="mt-1 text-stone-500">{status}</p>}
    </div>
  );
}

function LaunchAtLogin() {
  const [on, setOn] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    desktop.launchAtLogin.get().then(setOn, () => setOn(false));
  }, []);
  return (
    <div className="mb-4">
      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          checked={!!on}
          disabled={on === null}
          onChange={async (e) => {
            const next = e.target.checked;
            try {
              await desktop.launchAtLogin.set(next);
              setOn(await desktop.launchAtLogin.get());
              setError(null);
            } catch (err) {
              setError(String(err));
            }
          }}
        />
        <span>Start Graphien in the tray when I log in</span>
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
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
      <LaunchAtLogin />
      <ReminderSettings />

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

      <MarkdownMirror />
      <Updates />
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
