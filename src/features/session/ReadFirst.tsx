import { Button } from "../../components/ui";

/** Read-then-write: the passage on its own, before writing in its style. */
export function ReadFirst({
  passage,
  onDone,
}: {
  passage: { text: string; source: string };
  onDone: () => void;
}) {
  return (
    <section className="mx-auto max-w-2xl p-8" aria-label="Read first">
      <h1 className="mb-1 font-serif text-2xl font-semibold">Read it slowly</h1>
      <p className="mb-6 text-sm text-stone-500">
        Notice the sentence lengths, the rhythm, the kind of words, what it leaves out. Then write
        something of your own in the same style. The passage stays beside the editor.
      </p>
      <blockquote
        className="mb-6 border-l-2 border-amber-500 pl-4 font-serif text-lg leading-relaxed whitespace-pre-wrap"
        data-testid="imitate-passage"
      >
        {passage.text}
        {passage.source && (
          <footer className="mt-2 font-sans text-sm text-stone-500">{passage.source}</footer>
        )}
      </blockquote>
      <Button variant="primary" onClick={onDone}>
        Start writing
      </Button>
    </section>
  );
}
