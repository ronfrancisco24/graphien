import type { IssueKind, StyleIssue, StyleReport } from "../../lib/styleCheck";
import { Button } from "../../components/ui";

const LABELS: Record<IssueKind, string> = {
  passive: "Likely passive",
  adverb: "Adverbs",
  filler: "Fillers",
  repetition: "Repeated words",
  "long-sentence": "Long sentences",
};
const SWATCH: Record<IssueKind, string> = {
  passive: "bg-sky-500",
  adverb: "bg-violet-500",
  filler: "bg-amber-500",
  repetition: "bg-rose-500",
  "long-sentence": "bg-sky-200",
};

/** Results of an on-demand style check: suggestions only, never automatic changes. */
export function StylePanel({
  report,
  text,
  stale,
  onJump,
  onRecheck,
  onClose,
}: {
  report: StyleReport;
  /** The text the report was made from (to quote snippets). */
  text: string;
  /** The text has changed since the check. */
  stale: boolean;
  onJump: (issue: StyleIssue) => void;
  onRecheck: () => void;
  onClose: () => void;
}) {
  const kinds = Object.keys(LABELS) as IssueKind[];
  return (
    <section aria-label="Style check" data-testid="style-panel" className="text-sm">
      <div className="mb-2 flex items-center gap-2">
        <h2 className="font-semibold">Style check</h2>
        <Button variant="ghost" className="ml-auto" onClick={onRecheck}>
          {stale ? "Re-check" : "Refresh"}
        </Button>
        <Button variant="ghost" aria-label="Close style check" onClick={onClose}>
          ✕
        </Button>
      </div>
      <p className="mb-3 text-stone-600 dark:text-stone-400" data-testid="style-stats">
        {report.grade === null
          ? "Too short for a readability score"
          : `Grade level ${report.grade}`}{" "}
        · {report.adverbsPer100} adverbs per 100 words · {report.sentences} sentence
        {report.sentences === 1 ? "" : "s"}
      </p>
      {stale && <p className="mb-2 text-xs text-stone-500">The text changed since this check.</p>}
      {report.issues.length === 0 ? (
        <p>Nothing flagged. Read it aloud for the rest.</p>
      ) : (
        kinds.map((kind) => {
          const items = report.issues.filter((i) => i.kind === kind);
          if (!items.length) return null;
          return (
            <details key={kind} open={items.length <= 5} className="mb-2">
              <summary className="cursor-pointer">
                <span className={`mr-2 inline-block h-2 w-2 rounded-full ${SWATCH[kind]}`} />
                {LABELS[kind]} ({items.length})
              </summary>
              <ul className="mt-1 space-y-1 pl-4">
                {items.map((i) => (
                  <li key={`${i.from}-${i.kind}`}>
                    <button
                      type="button"
                      disabled={stale}
                      onClick={() => onJump(i)}
                      title={i.message}
                      className="text-left hover:underline disabled:no-underline disabled:opacity-60"
                    >
                      {kind === "long-sentence" ? i.message : `“${text.slice(i.from, i.to)}”`}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          );
        })
      )}
      <p className="mt-3 text-xs text-stone-500">
        These are hints, not rules. Keep what serves the piece.
      </p>
    </section>
  );
}
