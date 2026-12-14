import { addDays, localDateKey } from "../../lib/dates";

const LEVELS = [
  { min: 750, cls: "bg-amber-700 dark:bg-amber-400" },
  { min: 300, cls: "bg-amber-500" },
  { min: 150, cls: "bg-amber-300 dark:bg-amber-700" },
  { min: 1, cls: "bg-amber-200 dark:bg-amber-900" },
];

function cellClass(words: number | undefined): string {
  if (words === undefined) return "bg-stone-200 dark:bg-stone-800";
  return LEVELS.find((l) => words >= l.min)?.cls ?? "bg-amber-100 dark:bg-amber-950";
}

/** Calendar heatmap of words per day: one column per week (Mon–Sun), newest on the right. */
export function Heatmap({
  wordsByDay,
  today,
  weeks = 20,
}: {
  wordsByDay: Map<string, number>;
  today: Date;
  weeks?: number;
}) {
  // Newest weeks are on the right: start scrolled there when it doesn't fit.
  const scrollToNewest = (el: HTMLElement | null) => {
    if (el) el.scrollLeft = el.scrollWidth;
  };
  const mondayOffset = (today.getDay() + 6) % 7; // 0 = Monday
  const thisMonday = addDays(today, -mondayOffset);
  const firstMonday = addDays(thisMonday, -(weeks - 1) * 7);
  const todayKey = localDateKey(today);

  const columns = Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(firstMonday, w * 7 + d);
      const key = localDateKey(date);
      return { key, date, future: key > todayKey, words: wordsByDay.get(key) };
    }),
  );
  const daysWritten = columns.flat().filter((c) => c.words !== undefined).length;

  return (
    <figure ref={scrollToNewest} className="overflow-x-auto">
      <div className="flex gap-[3px]" aria-hidden="true" data-testid="heatmap">
        {columns.map((col, i) => (
          <div key={i} className="flex flex-col gap-[3px]">
            {col.map((c) => (
              <div
                key={c.key}
                title={
                  c.future
                    ? undefined
                    : `${c.date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}: ${c.words ?? 0} words`
                }
                className={`h-3 w-3 rounded-sm ${c.future ? "opacity-0" : cellClass(c.words)} ${
                  c.key === todayKey ? "ring-1 ring-stone-500" : ""
                }`}
              />
            ))}
          </div>
        ))}
      </div>
      <figcaption className="sr-only">
        Wrote on {daysWritten} of the last {weeks * 7} days.
      </figcaption>
    </figure>
  );
}
