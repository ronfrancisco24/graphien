/**
 * Screens with unsaved work register a save function here, so the app can
 * save everything before it hides to the tray or quits.
 */
const savers = new Set<() => Promise<unknown>>();

export function registerFlush(save: () => Promise<unknown>): () => void {
  savers.add(save);
  return () => {
    savers.delete(save);
  };
}

/** Runs every registered save; never throws. */
export async function flushAll(): Promise<void> {
  await Promise.allSettled([...savers].map((save) => save()));
}
