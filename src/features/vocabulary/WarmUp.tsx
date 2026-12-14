import { useEffect, useState } from "react";
import { getWords, type VocabWord } from "../../data/repos/vocab";
import { findUsages } from "../../lib/stem";
import { formatDuration } from "../../lib/sessionClock";
import { Button } from "../../components/ui";

const SECONDS = 120;

/** A two-minute drill before the session: one sentence per target word (docs/features.md §4). */
export function WarmUp({ wordIds, onDone }: { wordIds: string[]; onDone: () => void }) {
  const [words, setWords] = useState<VocabWord[]>([]);
  const [sentences, setSentences] = useState<Record<string, string>>({});
  const [left, setLeft] = useState(SECONDS);

  useEffect(() => {
    let cancelled = false;
    getWords(wordIds).then((w) => {
      if (!cancelled) setWords(w);
    });
    return () => {
      cancelled = true;
    };
  }, [wordIds]);

  useEffect(() => {
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);

  const used = (w: VocabWord) =>
    (findUsages(sentences[w.id] ?? "", [w.word]).get(w.word)?.length ?? 0) > 0;
  const done = words.length > 0 && words.every(used);

  return (
    <section className="mx-auto max-w-2xl p-8" aria-label="Vocabulary warm-up">
      <div className="mb-1 flex items-baseline">
        <h1 className="font-serif text-2xl font-semibold">Warm up</h1>
        <span className="ml-auto text-sm text-stone-500 tabular-nums" data-testid="warmup-timer">
          {left > 0 ? formatDuration(left) : "time's up"}
        </span>
      </div>
      <p className="mb-6 text-sm text-stone-500">
        One sentence for each word, then on to the session. Don't polish; just use the word.
      </p>
      <ol className="mb-6 space-y-4">
        {words.map((w) => (
          <li key={w.id}>
            <label htmlFor={`warm-${w.id}`} className="mb-1 block text-sm">
              <strong>{w.word}</strong>
              {w.definition && <span className="text-stone-500">: {w.definition}</span>}
              {used(w) && <span className="ml-2 text-green-700 dark:text-green-400">✓</span>}
            </label>
            <textarea
              id={`warm-${w.id}`}
              rows={2}
              className="w-full rounded border border-stone-300 bg-white px-2 py-1.5 font-serif focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none dark:border-stone-700 dark:bg-stone-900"
              value={sentences[w.id] ?? ""}
              onChange={(e) => setSentences({ ...sentences, [w.id]: e.target.value })}
            />
          </li>
        ))}
      </ol>
      <div className="flex gap-2">
        <Button variant="primary" onClick={onDone}>
          {done || left === 0 ? "Start the session" : "Skip to the session"}
        </Button>
      </div>
    </section>
  );
}
