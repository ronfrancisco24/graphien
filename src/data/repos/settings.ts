import type { AiModel } from "../../lib/aiFeedback";
import { getDb } from "../db";
import type { SessionConstraint } from "../types";
import type { MirrorState } from "../../lib/mirror";

/** A saved session setup, e.g. "Morning pages: Journal, 15 min". */
export interface SessionPreset {
  id: string;
  name: string;
  modeId: string;
  constraint: SessionConstraint;
  strict: boolean;
  styleLessonId?: string;
}

/** Typed settings keys and defaults. See docs/data-model.md "Settings". */
export type Theme = "system" | "light" | "dark" | "sepia";
export type EditorFont = "serif" | "sans" | "mono";
export type EditorWidth = "narrow" | "medium" | "wide";

export interface Settings {
  "appearance.theme": Theme;
  "editor.font": EditorFont;
  "editor.width": EditorWidth;
  /** Editor text size in px. */
  "editor.fontSize": number;
  "editor.vim": boolean;
  /** j/k move by wrapped line instead of by paragraph. */
  "editor.vimDisplayLines": boolean;
  "editor.relativeNumbers": boolean;
  /** User vim mappings (map / nmap / imap / vmap / noremap lines). */
  "editor.vimrc": string;
  "editor.focusMode": boolean;
  "editor.typewriter": boolean;
  /** Mode chosen for the last session, preselected next time. */
  "session.lastModeId": string;
  /** Chime when the time or word target is reached. */
  "session.chime": boolean;
  /** Missed days forgiven per 7 days before a streak resets. */
  "goals.graceDaysPerWeek": number;
  /** ISO time of the last JSON backup export, "" if never. */
  "data.lastBackupAt": string;
  /** Closing the window keeps Graphien running in the tray. */
  "app.closeToTray": boolean;
  /** Global shortcut that shows the window, e.g. "Ctrl+Alt+G". "" = none. */
  "app.showShortcut": string;
  /** Global shortcut that opens a new session. "" = none. */
  "app.sessionShortcut": string;
  "reminders.enabled": boolean;
  /** Local time, "HH:MM". */
  "reminders.time": string;
  /** Date key of the last day the reminder was handled (sent or not needed). */
  "reminders.lastHandled": string;
  /** Look up definitions online (sends only the word). */
  "online.dictionary": boolean;
  /** Offer AI feedback on pieces (sends a piece only when you confirm). */
  "ai.enabled": boolean;
  "ai.model": AiModel;
  /** Check GitHub Releases for a new version when the app starts. */
  "updates.autoCheck": boolean;
  /** Markdown mirror folder; empty = off. */
  "mirror.folder": string;
  /** What was last written to the mirror folder, by piece id. */
  "mirror.state": MirrorState;
  /** Modes left out of daily suggestions. */
  "modes.excluded": string[];
  "session.presets": SessionPreset[];
}

export const DEFAULT_SETTINGS: Settings = {
  "appearance.theme": "system",
  "editor.font": "serif",
  "editor.width": "medium",
  "editor.fontSize": 17,
  "editor.vim": false,
  "editor.vimDisplayLines": true,
  "editor.relativeNumbers": false,
  "editor.vimrc": "",
  "editor.focusMode": false,
  "editor.typewriter": false,
  "session.lastModeId": "journal",
  "session.chime": true,
  "goals.graceDaysPerWeek": 1,
  "data.lastBackupAt": "",
  "app.closeToTray": true,
  "app.showShortcut": "Ctrl+Alt+G",
  "app.sessionShortcut": "",
  "reminders.enabled": false,
  "reminders.time": "19:00",
  "reminders.lastHandled": "",
  "online.dictionary": false,
  "ai.enabled": false,
  "ai.model": "claude-opus-5-5",
  "updates.autoCheck": false,
  "mirror.folder": "",
  "mirror.state": {},
  "modes.excluded": [],
  "session.presets": [],
};

export async function getSetting<K extends keyof Settings>(key: K): Promise<Settings[K]> {
  const db = await getDb();
  const rows = await db.select<{ value: string }>(`SELECT value FROM settings WHERE key = $1`, [
    key,
  ]);
  return rows[0] ? (JSON.parse(rows[0].value) as Settings[K]) : DEFAULT_SETTINGS[key];
}

export async function setSetting<K extends keyof Settings>(
  key: K,
  value: Settings[K],
): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO settings (key, value) VALUES ($1, $2)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, JSON.stringify(value)],
  );
}
