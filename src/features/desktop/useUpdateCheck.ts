import { useEffect } from "react";
import { getSetting } from "../../data/repos/settings";
import { desktop } from "../../platform/desktop";
import { checkForUpdate } from "../../platform/updates";

/** If the user opted in, checks for a new version once per launch and says so. */
export function useUpdateCheck() {
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!(await getSetting("updates.autoCheck"))) return;
      const update = await checkForUpdate();
      if (update && !cancelled) {
        await desktop.notify(
          `Graphien ${update.version} is available`,
          "Install it from Settings → Desktop.",
        );
      }
    })().catch((e) => console.error("update check", e));
    return () => {
      cancelled = true;
    };
  }, []);
}
