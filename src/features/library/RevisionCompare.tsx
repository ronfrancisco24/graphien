import { useState } from "react";
import type { Revision } from "../../data/types";
import { diffRevisions } from "../../lib/revisionDiff";
import { inputClass } from "../../components/ui";

const label = (r: Revision) =>
  `${r.number} · ${new Date(r.createdAt).toLocaleDateString()}${r.note ? ` · ${r.note}` : ""}`;

/** Side-by-side choice of two revisions with an inline word diff. */
export function RevisionCompare({ revisions }: { revisions: Revision[] }) {
  const [fromId, setFromId] = useState(revisions[revisions.length - 2]?.id ?? "");
  const [toId, setToId] = useState(revisions[revisions.length - 1]?.id ?? "");
  const from = revisions.find((r) => r.id === fromId);
  const to = revisions.find((r) => r.id === toId);
  const diff = from && to ? diffRevisions(from.body, to.body) : null;

  const picker = (id: string, value: string, set: (v: string) => void, text: string) => (
    <label className="flex items-center gap-2 text-sm">
      {text}
      <select
        id={id}
        className={`${inputClass} w-auto`}
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        {revisions.map((r) => (
          <option key={r.id} value={r.id}>
            {label(r)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-4">
        {picker("compare-from", fromId, setFromId, "From")}
        {picker("compare-to", toId, setToId, "To")}
        {diff && (
          <span className="text-sm text-stone-500" data-testid="diff-stats">
            +{diff.stats.added} / −{diff.stats.removed} words
          </span>
        )}
      </div>
      {diff && (
        <div className="font-serif text-lg leading-relaxed whitespace-pre-wrap" data-testid="diff">
          {diff.parts.map((p, i) =>
            p.kind === "added" ? (
              <ins key={i} className="bg-green-200 no-underline dark:bg-green-900">
                {p.text}
              </ins>
            ) : p.kind === "removed" ? (
              <del key={i} className="bg-red-200 text-red-900 dark:bg-red-950 dark:text-red-300">
                {p.text}
              </del>
            ) : (
              <span key={i}>{p.text}</span>
            ),
          )}
        </div>
      )}
    </div>
  );
}
