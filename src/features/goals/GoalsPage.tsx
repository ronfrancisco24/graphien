import { Heatmap } from "./Heatmap";
import { GoalsSection } from "./GoalsSection";
import { StatsSection } from "./StatsSection";
import { FeedbackPatterns } from "../feedback/FeedbackPatterns";
import { useProgressData } from "./useProgressData";
import { useSetting } from "../settings/useSetting";
import { inputBase } from "../../components/ui";

const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;

export function GoalsPage() {
  const data = useProgressData();
  const [grace, setGrace] = useSetting("goals.graceDaysPerWeek");

  return (
    <section className="mx-auto max-w-3xl p-8">
      <h1 className="mb-6 font-serif text-2xl font-semibold">Goals</h1>
      <GoalsSection />
      <FeedbackPatterns />
      {data && (
        <>
          <dl className="mb-8 grid grid-cols-3 gap-4">
            {[
              ["Current streak", days(data.streak.current)],
              ["Best streak", days(data.streak.best)],
              ["Total words", [...data.byDay.values()].reduce((a, b) => a + b, 0).toLocaleString()],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded border border-stone-200 p-4 dark:border-stone-800"
              >
                <dt className="text-sm text-stone-500">{label}</dt>
                <dd className="font-serif text-2xl font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <h2 className="mb-2 text-sm font-semibold tracking-wide text-stone-500 uppercase">
            Last year
          </h2>
          <div className="mb-8">
            <Heatmap wordsByDay={data.byDay} today={data.today} weeks={53} />
          </div>
          <StatsSection />
        </>
      )}
      <label className="flex items-center gap-3 text-sm">
        Grace days per week
        <input
          type="number"
          min={0}
          max={3}
          className={`${inputBase} w-20`}
          value={grace}
          onChange={(e) => setGrace(Math.min(3, Math.max(0, Number(e.target.value) || 0)))}
        />
      </label>
      <p className="mt-1 text-sm text-stone-500">
        Missed days forgiven in any 7 days before your streak resets.
      </p>
    </section>
  );
}
