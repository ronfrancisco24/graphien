import { MODES } from "../../content/modes";
import { useSetting } from "./useSetting";

export function ModesSection() {
  const [excluded, setExcluded] = useSetting("modes.excluded");
  return (
    <>
      <p className="mb-3 text-sm text-stone-500">
        Today suggests a mode you haven't used in a while. Untick modes to leave them out of
        suggestions; you can still pick them yourself.
      </p>
      <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
        {MODES.map((m) => (
          <label key={m.id} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={!excluded.includes(m.id)}
              onChange={(e) =>
                setExcluded(
                  e.target.checked ? excluded.filter((id) => id !== m.id) : [...excluded, m.id],
                )
              }
            />
            {m.name}
          </label>
        ))}
      </div>
    </>
  );
}
