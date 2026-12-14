import { useEffect, useState } from "react";
import { STARTER_READING } from "../../content/reading";
import {
  addReading,
  listReading,
  READING_TYPES,
  type ReadingEntry,
  type ReadingType,
} from "../../data/repos/reading";
import { Button, Field, inputClass } from "../../components/ui";
import { ReadingEntryCard } from "./ReadingEntryCard";

const SECTIONS = [
  { status: "reading", title: "Reading now" },
  { status: "want", title: "Want to read" },
  { status: "finished", title: "Finished" },
] as const;

export function ReadingPage() {
  const [entries, setEntries] = useState<ReadingEntry[] | null>(null);
  const [version, setVersion] = useState(0);
  const [form, setForm] = useState({ title: "", author: "", type: "book" as ReadingType, url: "" });
  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    let cancelled = false;
    listReading().then((e) => {
      if (!cancelled) setEntries(e);
    });
    return () => {
      cancelled = true;
    };
  }, [version]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    await addReading(form);
    setForm({ title: "", author: "", type: form.type, url: "" });
    reload();
  }

  const onList = (title: string) =>
    entries?.some((e) => e.title.toLowerCase() === title.toLowerCase());
  const suggestions = STARTER_READING.filter((b) => !onList(b.title));

  return (
    <section className="mx-auto max-w-3xl p-8">
      <h1 className="mb-2 font-serif text-2xl font-semibold">Reading</h1>
      <p className="mb-8 text-sm text-stone-500">
        Good writers read. Log what you read, note what you learn, and pin the lessons you want
        beside your writing.
      </p>

      {entries && entries.length === 0 && (
        <p className="mb-8 text-stone-500">
          Nothing logged yet. Add something you're reading, or start below.
        </p>
      )}
      {SECTIONS.map(({ status, title }) => {
        const list = entries?.filter((e) => e.status === status) ?? [];
        if (!list.length) return null;
        return (
          <div key={status} className="mb-8">
            <h2 className="mb-1 font-semibold">
              {title} <span className="font-normal text-stone-500">({list.length})</span>
            </h2>
            <ul
              className="divide-y divide-stone-200 dark:divide-stone-800"
              data-testid={`reading-${status}`}
            >
              {list.map((e) => (
                <ReadingEntryCard key={e.id} entry={e} onChange={reload} />
              ))}
            </ul>
          </div>
        );
      })}

      <div className="grid gap-8 md:grid-cols-2">
        <form onSubmit={add} aria-label="Add reading">
          <h2 className="mb-3 font-semibold">Add something</h2>
          <Field label="Title" htmlFor="r-title">
            <input
              id="r-title"
              className={inputClass}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </Field>
          <Field label="Author" htmlFor="r-author">
            <input
              id="r-author"
              className={inputClass}
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Type" htmlFor="r-type">
              <select
                id="r-type"
                className={inputClass}
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as ReadingType })}
              >
                {Object.entries(READING_TYPES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Link (optional)" htmlFor="r-url">
              <input
                id="r-url"
                type="url"
                className={inputClass}
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
              />
            </Field>
          </div>
          <Button type="submit" variant="primary" disabled={!form.title.trim()}>
            Add to reading log
          </Button>
        </form>

        {suggestions.length > 0 && (
          <div>
            <h2 className="mb-3 font-semibold">Writing guides and craft books</h2>
            <ul className="space-y-3 text-sm">
              {suggestions.map((b) => (
                <li key={b.title} className="flex items-start gap-3">
                  <div className="flex-1">
                    <div className="font-medium">
                      {b.title} <span className="font-normal text-stone-500">· {b.author}</span>
                    </div>
                    <div className="text-stone-500">{b.why}</div>
                  </div>
                  <Button
                    aria-label={`Want to read ${b.title}`}
                    onClick={async () => {
                      await addReading({ title: b.title, author: b.author, type: b.type });
                      reload();
                    }}
                  >
                    + List
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
