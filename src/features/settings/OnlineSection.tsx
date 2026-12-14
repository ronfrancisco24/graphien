import { useEffect, useState } from "react";
import { Button, Field, inputBase } from "../../components/ui";
import { AI_MODELS, type AiModel } from "../../lib/aiFeedback";
import { isTauri } from "../../platform";
import { apiKey } from "../../platform/secrets";
import { Toggle } from "./Toggle";
import { useSetting } from "./useSetting";

/** Features that reach the internet. All off by default; your writing is never sent here. */
export function OnlineSection() {
  const [dictionary, setDictionary] = useSetting("online.dictionary");
  const [ai, setAi] = useSetting("ai.enabled");
  return (
    <>
      <p className="mb-4 text-sm text-stone-500">
        Graphien works offline. These features reach the internet only when you turn them on.
      </p>
      <Toggle
        label="Dictionary lookup"
        hint="Fills in definitions on the Vocabulary page from dictionaryapi.dev. Sends only the word you look up."
        checked={dictionary}
        onChange={setDictionary}
      />
      <Toggle
        label="AI feedback"
        hint="Adds “Get AI feedback” to each piece. A piece is sent to Anthropic's Claude API, with your own key, only when you press Send after reading exactly what will go."
        checked={ai}
        onChange={setAi}
      />
      {ai && <AiSettings />}
    </>
  );
}

function AiSettings() {
  const [model, setModel] = useSetting("ai.model");
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    apiKey.get().then(
      (k) => setHasKey(!!k),
      (e) => setError(String(e)),
    );
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await apiKey.set(draft);
      setDraft("");
      setHasKey(true);
    } catch (err) {
      setError(String(err));
    }
  }

  async function remove() {
    setError("");
    try {
      await apiKey.remove();
      setHasKey(false);
    } catch (err) {
      setError(String(err));
    }
  }

  const where = isTauri() ? "your system keychain" : "memory until you reload (browser preview)";

  return (
    <div className="mb-4 ml-7">
      <Field label="Model" htmlFor="ai-model">
        <select
          id="ai-model"
          className={`${inputBase} w-auto`}
          value={model}
          onChange={(e) => setModel(e.target.value as AiModel)}
        >
          {AI_MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </Field>
      {hasKey ? (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span>API key saved in {where}.</span>
          <Button variant="danger" onClick={remove}>
            Remove key
          </Button>
        </div>
      ) : (
        hasKey === false && (
          <form onSubmit={save} aria-label="API key">
            <Field label="Anthropic API key" htmlFor="ai-key">
              <div className="flex gap-2">
                <input
                  id="ai-key"
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="sk-ant-…"
                  className={`${inputBase} w-80`}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <Button type="submit" variant="primary" disabled={!draft.trim()}>
                  Save key
                </Button>
              </div>
            </Field>
            <p className="text-sm text-stone-500">
              Create a key at platform.claude.com under API keys. Usage is billed to that account.
              The key is stored in {where}, never in your database or backups.
            </p>
          </form>
        )
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
