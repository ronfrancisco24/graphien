import { useEffect, useState } from "react";
import { currentBodies } from "../../data/repos/pieces";
import { findOverused, type OverusedWord } from "../../lib/overused";

/** Crutch words you lean on across the library, with what to try instead. */
export function OverusedWords() {
  const [words, setWords] = useState<OverusedWord[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    currentBodies().then((texts) => {
      if (!cancelled) setWords(findOverused(texts));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!words?.length) return null;
  return (
    <section aria-labelledby="overused-heading" className="mb-8">
      <h2 id="overused-heading" className="mb-1 font-semibold">
        Words you lean on
      </h2>
      <p className="mb-3 text-sm text-stone-500">
        Across all your pieces. Not wrong, just worth noticing.
      </p>
      <ul className="space-y-1 text-sm" data-testid="overused-words">
        {words.map((w) => (
          <li key={w.word}>
            <strong>{w.word}</strong>{" "}
            <span className="text-stone-500">
              {w.count}× in {w.pieces} pieces ({w.per1000} per 1,000 words)
            </span>{" "}
            · try {w.suggestion}
          </li>
        ))}
      </ul>
    </section>
  );
}
