import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_SETTINGS, getSetting, setSetting, type Settings } from "../../data/repos/settings";

type Listener = (value: unknown) => void;
const listeners = new Map<keyof Settings, Set<Listener>>();

/**
 * Reads a setting from the database and writes changes back. Every component
 * using the same key sees changes at once. A change made before the stored
 * value has loaded wins over the late load.
 */
export function useSetting<K extends keyof Settings>(key: K) {
  const [value, setValue] = useState<Settings[K]>(DEFAULT_SETTINGS[key]);
  const changed = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const listener: Listener = (v) => {
      changed.current = true;
      setValue(v as Settings[K]);
    };
    let set = listeners.get(key);
    if (!set) listeners.set(key, (set = new Set()));
    set.add(listener);

    getSetting(key).then((v) => {
      if (!cancelled && !changed.current) setValue(v);
    });
    return () => {
      cancelled = true;
      set.delete(listener);
    };
  }, [key]);

  const update = useCallback(
    (next: Settings[K]) => {
      for (const l of listeners.get(key) ?? []) l(next);
      void setSetting(key, next);
    },
    [key],
  );

  return [value, update] as const;
}
