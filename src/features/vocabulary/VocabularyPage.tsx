import { useEffect, useState } from "react";
import { PACKS } from "../../content/vocab";
import { addPack, addWord, deleteWord, listWords, type VocabWord } from "../../data/repos/vocab";
import type { VocabStatus } from "../../lib/spacedReview";
import { Button, Field, inputClass } from "../../components/ui";
import { OverusedWords } from "./OverusedWords";
import { DictionaryLookup } from "./DictionaryLookup";
import { useSetting } from "../settings/useSetting";

const STATUS_STYLE: Record<VocabStatus, string> = {
  new: "bg-stone-200 dark:bg-stone-800",
  practicing: "bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-100",
  confident: "bg-green-200 text-green-900 dark:bg-green-900 dark:text-green-100",
};

export function VocabularyPage() {
  const [words, setWords] = useState<VocabWord[] | null>(null);
  const [filter, setFilter] = useState<VocabStatus | "">("");
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState({ word: "", partOfSpeech: "", definition: "", example: "" });
  const reload = () => setVersion((v) => v + 1);
  const [dictionary] = useSetting("online.dictionary");

  useEffect(() => {
    let cancelled = false;
    listWords().then((w) => {
      if (!cancelled) setWords(w);
    });
    return () => {
      cancelled = true;
    };
  }, [version]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!form.word.trim()) return;
    await addWord(form);
    setForm({ word: "", partOfSpeech: "", definition: "", example: "" });
    reload();
  }

  const now = new Date().toISOString();
  const shown = (words ?? []).filter((w) => !filter || w.status === filter);
  const count = (s: VocabStatus) => words?.filter((w) => w.status === s).length ?? 0;
  const due = words?.filter((w) => !w.nextReviewAt || w.nextReviewAt <= now).length ?? 0;

  return (
    <section className="mx-auto max-w-3xl p-8">
      <h1 className="mb-2 font-serif text-2xl font-semibold">Vocabulary</h1>
      <p className="mb-6 text-sm text-stone-500" data-testid="vocab-summary">
        {words?.length ?? 0} words · {count("new")} new · {count("practicing")} practicing ·{" "}
        {count("confident")} confident · {due} due for practice
      </p>

      <div className="mb-8 grid gap-8 md:grid-cols-2">
        <form onSubmit={add} aria-label="Add a word">
          <h2 className="mb-3 font-semibold">Add a word</h2>
          <div className="grid grid-cols-[2fr_1fr] gap-2">
            <Field label="Word" htmlFor="v-word">
              <input
                id="v-word"
                className={inputClass}
                value={form.word}
                onChange={(e) => setForm({ ...form, word: e.target.value })}
              />
            </Field>
            <Field label="Part of speech" htmlFor="v-pos">
              <input
                id="v-pos"
                className={inputClass}
                value={form.partOfSpeech}
                onChange={(e) => setForm({ ...form, partOfSpeech: e.target.value })}
              />
            </Field>
          </div>
          {dictionary && (
            <DictionaryLookup
              word={form.word}
              onPick={(s) =>
                setForm({
                  ...form,
                  partOfSpeech: s.partOfSpeech,
                  definition: s.definition,
                  example: s.example ?? form.example,
                })
              }
            />
          )}
          <Field label="Definition" htmlFor="v-def">
            <input
              id="v-def"
              className={inputClass}
              value={form.definition}
              onChange={(e) => setForm({ ...form, definition: e.target.value })}
            />
          </Field>
          <Field label="Example sentence" htmlFor="v-ex">
            <input
              id="v-ex"
              className={inputClass}
              value={form.example}
              onChange={(e) => setForm({ ...form, example: e.target.value })}
            />
          </Field>
          <Button type="submit" variant="primary" disabled={!form.word.trim()}>
            Add word
          </Button>
        </form>

        <div>
          <h2 className="mb-3 font-semibold">Word packs</h2>
          <ul className="space-y-3">
            {PACKS.map((p) => (
              <li key={p.id} className="flex items-start gap-3">
                <div className="flex-1 text-sm">
                  <div className="font-medium">{p.name}</div>
                  <div className="text-stone-500">{p.description}</div>
                </div>
                <Button
                  aria-label={`Add ${p.name}`}
                  onClick={async () => {
                    const n = await addPack(p.id);
                    setMessage(
                      n ? `Added ${n} words from ${p.name}.` : `You already have all of ${p.name}.`,
                    );
                    reload();
                  }}
                >
                  Add {p.words.length}
                </Button>
              </li>
            ))}
          </ul>
          {message && (
            <p role="status" className="mt-3 text-sm text-stone-600">
              {message}
            </p>
          )}
        </div>
      </div>

      <OverusedWords />

      <div className="mb-3 flex items-center gap-3">
        <h2 className="font-semibold">Word bank</h2>
        <select
          aria-label="Status"
          className={`${inputClass} ml-auto w-auto`}
          value={filter}
          onChange={(e) => setFilter(e.target.value as VocabStatus | "")}
        >
          <option value="">All</option>
          <option value="new">New</option>
          <option value="practicing">Practicing</option>
          <option value="confident">Confident</option>
        </select>
      </div>
      {words && shown.length === 0 ? (
        <p className="text-stone-500">
          {words.length === 0
            ? "No words yet. Add one, or start with a pack."
            : "No words with this status."}
        </p>
      ) : (
        <ul className="divide-y divide-stone-200 dark:divide-stone-800" data-testid="word-list">
          {shown.map((w) => (
            <li key={w.id} className="flex items-start gap-3 py-3">
              <div className="flex-1">
                <div>
                  <span className="font-serif text-lg font-semibold">{w.word}</span>
                  {w.partOfSpeech && (
                    <span className="ml-2 text-sm text-stone-500 italic">{w.partOfSpeech}</span>
                  )}
                  <span className={`ml-2 rounded px-1.5 py-0.5 text-xs ${STATUS_STYLE[w.status]}`}>
                    {w.status}
                  </span>
                </div>
                {w.definition && <div className="text-sm">{w.definition}</div>}
                {w.example && <div className="text-sm text-stone-500 italic">“{w.example}”</div>}
                <div className="mt-1 text-xs text-stone-500">
                  used {w.usageCount} time{w.usageCount === 1 ? "" : "s"}
                  {w.nextReviewAt &&
                    ` · next practice ${new Date(w.nextReviewAt).toLocaleDateString()}`}
                </div>
              </div>
              <Button
                variant="ghost"
                aria-label={`Delete ${w.word}`}
                onClick={async () => {
                  if (!window.confirm(`Remove “${w.word}” from your word bank?`)) return;
                  await deleteWord(w.id);
                  reload();
                }}
              >
                ✕
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
