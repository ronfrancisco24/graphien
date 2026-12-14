import { useState } from "react";
import {
  deleteReading,
  READING_TYPES,
  updateReading,
  type ReadingEntry,
  type ReadingStatus,
} from "../../data/repos/reading";
import { Button, inputBase, inputClass } from "../../components/ui";

/** One entry: status, notes and takeaways. Changes save as you go. */
export function ReadingEntryCard({
  entry,
  onChange,
}: {
  entry: ReadingEntry;
  onChange: () => void;
}) {
  const [open, setOpen] = useState(entry.status === "reading");
  const [takeaway, setTakeaway] = useState("");
  const update = async (changes: Parameters<typeof updateReading>[1]) => {
    await updateReading(entry.id, changes);
    onChange();
  };

  return (
    <li className="py-3" aria-label={entry.title}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="min-w-0 flex-1 text-left"
        >
          <span className="font-medium">{entry.title}</span>
          {entry.author && <span className="text-stone-500"> · {entry.author}</span>}{" "}
          <span className="ml-2 text-xs text-stone-500">
            {READING_TYPES[entry.type]}
            {entry.takeaways.length > 0 &&
              ` · ${entry.takeaways.length} takeaway${entry.takeaways.length === 1 ? "" : "s"}`}
          </span>
        </button>
        <select
          aria-label={`Status of ${entry.title}`}
          className={`${inputBase} w-auto`}
          value={entry.status}
          onChange={(e) => void update({ status: e.target.value as ReadingStatus })}
        >
          <option value="want">Want to read</option>
          <option value="reading">Reading</option>
          <option value="finished">Finished</option>
        </select>
      </div>

      {open && (
        <div className="mt-3 space-y-3 pl-2 text-sm">
          {entry.url && (
            <a
              href={entry.url}
              target="_blank"
              rel="noreferrer"
              className="text-amber-700 hover:underline"
            >
              {entry.url}
            </a>
          )}
          <label className="block">
            <span className="mb-1 block text-stone-600 dark:text-stone-400">Notes</span>
            <textarea
              rows={3}
              className={inputClass}
              defaultValue={entry.notes}
              onBlur={(e) =>
                e.target.value !== entry.notes && void update({ notes: e.target.value })
              }
            />
          </label>

          <div>
            <span className="mb-1 block text-stone-600 dark:text-stone-400">Takeaways</span>
            <ul className="mb-2 space-y-1">
              {entry.takeaways.map((t) => (
                <li key={t.id} className="flex items-start gap-2">
                  <button
                    type="button"
                    aria-pressed={t.pinned}
                    aria-label={t.pinned ? `Unpin “${t.text}”` : `Pin “${t.text}”`}
                    title="Pinned takeaways show beside your writing"
                    className={t.pinned ? "text-amber-600" : "text-stone-400 hover:text-stone-700"}
                    onClick={() =>
                      void update({
                        takeaways: entry.takeaways.map((x) =>
                          x.id === t.id ? { ...x, pinned: !x.pinned } : x,
                        ),
                      })
                    }
                  >
                    {t.pinned ? "★" : "☆"}
                  </button>
                  <span className="flex-1">{t.text}</span>
                  <button
                    type="button"
                    aria-label={`Remove “${t.text}”`}
                    className="text-stone-400 hover:text-stone-700"
                    onClick={() =>
                      void update({ takeaways: entry.takeaways.filter((x) => x.id !== t.id) })
                    }
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!takeaway.trim()) return;
                void update({
                  takeaways: [
                    ...entry.takeaways,
                    { id: crypto.randomUUID(), text: takeaway.trim(), pinned: false },
                  ],
                });
                setTakeaway("");
              }}
            >
              <input
                aria-label={`New takeaway from ${entry.title}`}
                placeholder="A lesson to remember…"
                className={inputClass}
                value={takeaway}
                onChange={(e) => setTakeaway(e.target.value)}
              />
              <Button type="submit" disabled={!takeaway.trim()}>
                Add
              </Button>
            </form>
          </div>

          <Button
            variant="ghost"
            onClick={async () => {
              if (!window.confirm(`Remove “${entry.title}” from your reading log?`)) return;
              await deleteReading(entry.id);
              onChange();
            }}
          >
            Remove from log
          </Button>
        </div>
      )}
    </li>
  );
}
