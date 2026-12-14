import { useCallback, useEffect, useState } from "react";
import { listFeedback, type FeedbackItem } from "../../data/repos/feedback";

/** A piece's open feedback items, plus which ones the next revision addresses. */
export function useOpenFeedback(pieceId: string | undefined) {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!pieceId) return;
    let cancelled = false;
    listFeedback(pieceId, "open").then((f) => {
      if (!cancelled) setItems(f);
    });
    return () => {
      cancelled = true;
    };
  }, [pieceId, version]);

  const toggle = useCallback(
    (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])),
    [],
  );
  /** After saving: the addressed items are no longer open. */
  const reload = useCallback(() => {
    setSelected([]);
    setVersion((v) => v + 1);
  }, []);
  return { items, selected, toggle, reload };
}
