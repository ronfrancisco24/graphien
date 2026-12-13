import { useEffect, useState } from "react";
import { listSessions } from "../../data/repos/sessions";
import { wordsByDay } from "../../lib/dates";
import { computeStreak, type StreakResult } from "../../lib/streaks";
import { useSetting } from "../settings/useSetting";

export interface ProgressData {
  byDay: Map<string, number>;
  streak: StreakResult;
  today: Date;
}

/** Words per day and the streak, from finished sessions. */
export function useProgressData(): ProgressData | null {
  const [grace] = useSetting("goals.graceDaysPerWeek");
  const [byDay, setByDay] = useState<Map<string, number> | null>(null);

  useEffect(() => {
    let cancelled = false;
    listSessions().then((sessions) => {
      if (!cancelled) setByDay(wordsByDay(sessions));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!byDay) return null;
  const today = new Date();
  return { byDay, today, streak: computeStreak(byDay.keys(), today, grace) };
}
