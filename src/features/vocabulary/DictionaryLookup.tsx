import { useState } from "react";
import { lookUp, NotFoundError, type DictionarySense } from "../../lib/dictionary";
import { Button } from "../../components/ui";

/** "Look up" for the add-word form; choosing a sense fills the form. Online, opt-in. */
export function DictionaryLookup({
  word,
  onPick,
}: {
  word: string;
  onPick: (sense: DictionarySense) => void;
}) {
  const [senses, setSenses] = useState<DictionarySense[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    setMessage(null);
    setSenses(null);
    try {
      setSenses(await lookUp(word));
    } catch (e) {
      setMessage(
        e instanceof NotFoundError ? e.message : "Couldn't reach the dictionary. Are you online?",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-3 text-sm">
      <Button onClick={() => void run()} disabled={!word.trim() || busy}>
        {busy ? "Looking up…" : "Look up"}
      </Button>
      {message && (
        <p role="status" className="mt-1 text-stone-500">
          {message}
        </p>
      )}
      {senses && (
        <ul className="mt-2 space-y-1" aria-label="Definitions">
          {senses.map((s, i) => (
            <li key={i}>
              <button
                type="button"
                className="text-left hover:underline"
                onClick={() => {
                  onPick(s);
                  setSenses(null);
                }}
              >
                <em className="text-stone-500">{s.partOfSpeech}</em> {s.definition}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
