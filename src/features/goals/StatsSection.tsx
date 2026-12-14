import { useEffect, useState } from "react";
import { listSessions } from "../../data/repos/sessions";
import { listPieces } from "../../data/repos/pieces";
import { listWords } from "../../data/repos/vocab";
import { computeStats, type WritingStats } from "../../lib/stats";
import { getMode } from "../../content/modes";

export function StatsSection() {
  const [stats, setStats] = useState<WritingStats | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listSessions(), listPieces(), listWords()]).then(([sessions, pieces, vocab]) => {
      if (!cancelled) setStats(computeStats({ sessions, pieces, vocab }));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!stats || stats.sessions === 0) return null;
  const top = stats.modes[0]?.sessions ?? 1;
  const tiles: [string, string][] = [
    ["Sessions", stats.sessions.toLocaleString()],
    ["Average session", `${stats.avgMinutes} min`],
    ["Words per minute", String(stats.wordsPerMinute)],
    ["Revisions per piece", String(stats.avgRevisions)],
    ["Vocabulary", `${stats.vocab.confident} of ${stats.vocab.total} confident`],
  ];

  return (
    <section aria-labelledby="stats-heading" className="mb-10">
      <h2
        id="stats-heading"
        className="mb-3 text-sm font-semibold tracking-wide text-stone-500 uppercase"
      >
        Stats
      </h2>
      <dl className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3" data-testid="stats">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded border border-stone-200 p-3 dark:border-stone-800">
            <dt className="text-xs text-stone-500">{label}</dt>
            <dd className="font-serif text-lg font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      {stats.modes.length > 0 && (
        <>
          <h3 className="mb-2 text-sm font-medium">Sessions by mode</h3>
          <ul className="space-y-1.5" data-testid="mode-distribution">
            {stats.modes.map((m) => {
              const name = getMode(m.modeId)?.name ?? m.modeId;
              return (
                <li
                  key={m.modeId}
                  className="grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3 text-sm"
                  title={`${name}: ${m.sessions} session${m.sessions === 1 ? "" : "s"}`}
                >
                  <span className="truncate">{name}</span>
                  <span className="h-3" aria-hidden>
                    <span
                      className="block h-full rounded-r bg-amber-500 dark:bg-amber-400"
                      style={{ width: `${(m.sessions / top) * 100}%` }}
                    />
                  </span>
                  <span className="text-right text-stone-600 tabular-nums dark:text-stone-400">
                    {m.sessions}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
