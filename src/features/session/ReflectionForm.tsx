import { useState } from "react";
import { getMode } from "../../content/modes";
import type { Draft, Reflection } from "../../data/types";
import { countWords } from "../../lib/wordCount";
import { suggestTitle } from "../../lib/title";
import { formatDuration } from "../../lib/sessionClock";
import { Button, Field, inputClass } from "../../components/ui";

export function ReflectionForm({
  draft,
  onSave,
  onBack,
}: {
  draft: Draft;
  onSave: (title: string, reflection: Reflection) => Promise<void>;
  onBack: () => void;
}) {
  const mode = getMode(draft.setup.modeId);
  const checklist = mode?.reviewChecklist ?? [];
  const [title, setTitle] = useState(() => suggestTitle(draft.body, draft.setup.promptText));
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [metPurpose, setMetPurpose] = useState<Reflection["metPurpose"]>();
  const [hardest, setHardest] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(title, {
        checklist: Object.fromEntries(checklist.map((item) => [item, !!checked[item]])),
        metPurpose,
        hardest: hardest.trim() || undefined,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-2xl p-8" aria-label="Reflection">
      <h1 className="mb-1 font-serif text-2xl font-semibold">Look back</h1>
      <p className="mb-6 text-sm text-stone-500">
        {countWords(draft.body)} words in {formatDuration(draft.activeSeconds)}
      </p>

      {draft.setup.kind === "new" && (
        <Field label="Title" htmlFor="title">
          <input
            id="title"
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
      )}

      {checklist.length > 0 && (
        <fieldset className="mb-6">
          <legend className="mb-2 text-sm font-medium">Self-review</legend>
          {checklist.map((item) => (
            <label key={item} className="mb-1 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!checked[item]}
                onChange={(e) => setChecked((c) => ({ ...c, [item]: e.target.checked }))}
              />
              {item}
            </label>
          ))}
        </fieldset>
      )}

      {(draft.setup.audience || draft.setup.purpose) && (
        <fieldset className="mb-6">
          <legend className="mb-2 text-sm font-medium">
            Did it serve {draft.setup.audience ? `"${draft.setup.audience}"` : "the audience"}
            {draft.setup.purpose ? ` and "${draft.setup.purpose}"` : ""}?
          </legend>
          <div className="flex gap-4 text-sm">
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <label key={n} className="flex items-center gap-1">
                <input
                  type="radio"
                  name="metPurpose"
                  checked={metPurpose === n}
                  onChange={() => setMetPurpose(n)}
                />
                {n}
              </label>
            ))}
            <span className="text-stone-500">1 = not at all · 5 = completely</span>
          </div>
        </fieldset>
      )}

      <Field label="What was hard?" htmlFor="hardest">
        <textarea
          id="hardest"
          rows={3}
          className={inputClass}
          value={hardest}
          onChange={(e) => setHardest(e.target.value)}
          placeholder="Optional: a note for when you revise this"
        />
      </Field>

      <div className="flex gap-2">
        <Button type="submit" variant="primary" disabled={saving}>
          Save
        </Button>
        <Button onClick={onBack}>Back to writing</Button>
      </div>
    </form>
  );
}
