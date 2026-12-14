import { useEffect } from "react";
import { useNavigate } from "react-router";
import { isTauri } from "../../platform";
import { desktop, listenDesktopEvents } from "../../platform/desktop";
import { localDateKey } from "../../lib/dates";
import { useSetting } from "../settings/useSetting";
import { useProgressData } from "../goals/useProgressData";
import { setShortcutError } from "./shortcutError";
import { useDailyReminder } from "./useDailyReminder";
import { useMarkdownMirror } from "./markdownMirror";
import { useUpdateCheck } from "./useUpdateCheck";

/** Connects the app to the tray, window and shortcuts. Renders nothing; desktop only. */
export function DesktopBridge() {
  return isTauri() ? <Bridge /> : null;
}

function Bridge() {
  const navigate = useNavigate();
  const [closeToTray] = useSetting("app.closeToTray");
  const [showShortcut] = useSetting("app.showShortcut");
  const [sessionShortcut] = useSetting("app.sessionShortcut");
  const progress = useProgressData();
  useDailyReminder();
  useUpdateCheck();
  const [mirrorFolder] = useSetting("mirror.folder");
  useMarkdownMirror(mirrorFolder);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    listenDesktopEvents((path) => navigate(path)).then((u) => {
      if (cancelled) u();
      else stop = u;
    });
    void desktop.dailyBackup(localDateKey(new Date())).catch((e) => console.error("backup", e));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [navigate]);

  useEffect(() => {
    void desktop.setCloseToTray(closeToTray);
  }, [closeToTray]);

  useEffect(() => {
    desktop
      .setShortcuts(showShortcut, sessionShortcut)
      .then(() => setShortcutError(null))
      .catch((e) => setShortcutError(String(e)));
  }, [showShortcut, sessionShortcut]);

  useEffect(() => {
    if (!progress) return;
    const { streak } = progress;
    void desktop.setTrayTooltip(
      `Graphien · ${streak.current}-day streak · ${streak.wroteToday ? "written today" : "not written yet today"}`,
    );
  }, [progress]);

  return null;
}
