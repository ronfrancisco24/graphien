import { useCallback, useEffect, useState } from "react";
import { DEFAULT_SETTINGS, getSetting, setSetting, type Settings } from "../../data/repos/settings";

/** Reads a setting from the database and writes changes back. */
export function useSetting<K extends keyof Settings>(key: K) {
  const [value, setValue] = useState<Settings[K]>(DEFAULT_SETTINGS[key]);

  useEffect(() => {
    let cancelled = false;
    getSetting(key).then((v) => {
      if (!cancelled) setValue(v);
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  const update = useCallback(
    (next: Settings[K]) => {
      setValue(next);
      void setSetting(key, next);
    },
    [key],
  );

  return [value, update] as const;
}
