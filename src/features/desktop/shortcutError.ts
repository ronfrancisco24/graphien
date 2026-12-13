import { useEffect, useState } from "react";

/** Last error from registering global shortcuts, shown in Settings. */
let current: string | null = null;
const listeners = new Set<(e: string | null) => void>();

export function setShortcutError(e: string | null): void {
  current = e;
  listeners.forEach((l) => l(e));
}

export function useShortcutError(): string | null {
  const [error, setError] = useState(current);
  useEffect(() => {
    listeners.add(setError);
    return () => void listeners.delete(setError);
  }, []);
  return error;
}
