import { localDateKey } from "../../lib/dates";
import { Heatmap } from "./Heatmap";
import { useProgressData } from "./useProgressData";

/** Compact streak + heatmap strip for the Today screen. */
export function StreakSummary() {
  const data = useProgressData();
  if (!data) return null;
  const { streak, byDay, today } = data;
  const todayWords = byDay.get(localDateKey(today)) ?? 0;

  return (
    <div
      className="mx-auto flex max-w-2xl flex-wrap items-center gap-6 px-8 pt-8"
      data-testid="streak-summary"
    >
      <div>
        <div className="font-serif text-3xl font-semibold" data-testid="streak">
          {streak.current}{" "}
          <span className="text-base font-normal text-stone-500">
            day{streak.current === 1 ? "" : "s"} streak
          </span>
        </div>
        <div className="text-sm text-stone-500">
          {streak.wroteToday ? `${todayWords} words today` : "Not written yet today"}
          {streak.graceUsed > 0 && " · grace day used this week"}
        </div>
      </div>
      <div className="ml-auto">
        <Heatmap wordsByDay={byDay} today={today} weeks={16} />
      </div>
    </div>
  );
}
