import { Toggle } from "./Toggle";
import { useSetting } from "./useSetting";

/** Features that reach the internet. All off by default; your writing is never sent here. */
export function OnlineSection() {
  const [dictionary, setDictionary] = useSetting("online.dictionary");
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
    </>
  );
}
