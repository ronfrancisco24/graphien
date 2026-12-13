import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_SETTINGS, getSetting, setSetting, type Settings } from "../../data/repos/settings";

/**
 * Reads a setting from the database and writes changes back.
 * A change made before the stored value has loaded wins over the late load.
 */
export function useSetting<K extends keyof Settings>(key: K) {
  const [value, setValue] = useState<Settings[K]>(DEFAULT_SETTINGS[key]);
  const changedByUser = useRef(false);

  useEffect(() => {
    let cancelled = false;
    getSetting(key).then((v) => {
      if (!cancelled && !changedByUser.current) setValue(v);
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  const update = useCallback(
    (next: Settings[K]) => {
      changedByUser.current = true;
      setValue(next);
      void setSetting(key, next);
    },
    [key],
  );

  return [value, update] as const;
}
