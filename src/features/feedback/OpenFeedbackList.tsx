import type { FeedbackItem } from "../../data/repos/feedback";

/** Open feedback while revising; with `onToggle`, each item can be ticked as addressed. */
export function OpenFeedbackList({
  items,
  selected = [],
  onToggle,
}: {
  items: FeedbackItem[];
  selected?: string[];
  onToggle?: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <div className="text-sm" data-testid="open-feedback">
      <h2 className="mb-1 font-semibold">Open feedback ({items.length})</h2>
      {onToggle && (
        <p className="mb-2 text-xs text-stone-500">Tick what this revision addresses.</p>
      )}
      <ul className="space-y-2">
        {items.map((i) => {
          const who = i.source === "self" ? "Myself" : (i.author ?? "A reader");
          const text = (
            <>
              <span className="block text-xs text-stone-500">
                {who}
                {i.category ? ` · ${i.category}` : ""}
              </span>
              <span className="whitespace-pre-wrap">{i.text}</span>
            </>
          );
          return (
            <li key={i.id}>
              {onToggle ? (
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={selected.includes(i.id)}
                    onChange={() => onToggle(i.id)}
                    aria-label={`Addressed: ${i.text}`}
                  />
                  <span>{text}</span>
                </label>
              ) : (
                text
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
