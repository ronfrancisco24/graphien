import { useState } from "react";
import { Button } from "../../components/ui";
import { checkForUpdate, type AvailableUpdate } from "../../platform/updates";
import { Toggle } from "./Toggle";
import { useSetting } from "./useSetting";

type State =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "none" }
  | { kind: "available"; update: AvailableUpdate }
  | { kind: "installing"; progress: number | null }
  | { kind: "error"; message: string };

/** Opt-in update checks against GitHub Releases, and a manual check. */
export function Updates() {
  const [autoCheck, setAutoCheck] = useSetting("updates.autoCheck");
  const [state, setState] = useState<State>({ kind: "idle" });

  async function check() {
    setState({ kind: "checking" });
    try {
      const update = await checkForUpdate();
      setState(update ? { kind: "available", update } : { kind: "none" });
    } catch (e) {
      setState({ kind: "error", message: String(e) });
    }
  }

  async function install(update: AvailableUpdate) {
    setState({ kind: "installing", progress: null });
    try {
      await update.install((progress) => setState({ kind: "installing", progress }));
    } catch (e) {
      setState({ kind: "error", message: String(e) });
    }
  }

  return (
    <div className="mt-6">
      <Toggle
        label="Check for updates when Graphien starts"
        hint="Asks GitHub for the latest release. Sends nothing about you or your writing."
        checked={autoCheck}
        onChange={setAutoCheck}
      />
      <div className="flex flex-wrap items-center gap-3 text-sm" aria-live="polite">
        <Button onClick={check} disabled={state.kind === "checking" || state.kind === "installing"}>
          Check now
        </Button>
        {state.kind === "checking" && <span>Checking…</span>}
        {state.kind === "none" && <span>You have the latest version.</span>}
        {state.kind === "installing" && (
          <span>
            Installing
            {state.progress !== null ? ` ${Math.round(state.progress * 100)}%` : "…"} Graphien will
            restart.
          </span>
        )}
        {state.kind === "error" && (
          <span role="alert" className="text-red-600">
            Couldn't update: {state.message}
          </span>
        )}
      </div>
      {state.kind === "available" && (
        <div className="mt-3 rounded border border-stone-200 p-3 text-sm dark:border-stone-800">
          <p className="mb-1 font-medium">Version {state.update.version} is available.</p>
          {state.update.notes && (
            <p className="mb-2 whitespace-pre-wrap text-stone-500">{state.update.notes}</p>
          )}
          <Button variant="primary" onClick={() => install(state.update)}>
            Install and restart
          </Button>
        </div>
      )}
    </div>
  );
}
