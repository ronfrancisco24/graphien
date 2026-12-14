import { useEffect } from "react";
import { getSetting, setSetting } from "../../data/repos/settings";
import { listSessions } from "../../data/repos/sessions";
import { localDateKey } from "../../lib/dates";
import { reminderDue } from "../../lib/reminders";
import { desktop } from "../../platform/desktop";

const CHECK_EVERY_MS = 60_000;

/**
 * Sends the daily reminder if you haven't written by the chosen time. The
 * window lives on in the tray, so a once-a-minute check is enough, and it
 * catches up after sleep. Settings are read fresh each time.
 */
export function useDailyReminder() {
  useEffect(() => {
    let running = false;
    async function check() {
      if (running) return;
      running = true;
      try {
        const now = new Date();
        const [enabled, time, last, showShortcut] = await Promise.all([
          getSetting("reminders.enabled"),
          getSetting("reminders.time"),
          getSetting("reminders.lastHandled"),
          getSetting("app.showShortcut"),
        ]);
        if (!enabled || !reminderDue(now, time, last)) return;
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const wrote = (await listSessions({ since: today.toISOString() })).length > 0;
        await setSetting("reminders.lastHandled", localDateKey(now));
        if (!wrote) {
          await desktop.notify(
            "Time to write",
            `You haven't written today. ${showShortcut ? `Press ${showShortcut} or open` : "Open"} Graphien from the tray to start a session.`,
          );
        }
      } catch (e) {
        console.error("reminder", e);
      } finally {
        running = false;
      }
    }
    void check();
    const id = setInterval(() => void check(), CHECK_EVERY_MS);
    return () => clearInterval(id);
  }, []);
}
