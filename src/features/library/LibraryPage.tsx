import { useEffect, useState } from "react";
import { listPieces } from "../../data/repos/pieces";
import type { Piece } from "../../data/types";

export function LibraryPage() {
  const [pieces, setPieces] = useState<Piece[] | null>(null);

  useEffect(() => {
    listPieces().then(setPieces);
  }, []);

  return (
    <section className="mx-auto max-w-2xl p-8">
      <h1 className="mb-6 font-serif text-2xl font-semibold">Library</h1>
      {pieces === null ? null : pieces.length === 0 ? (
        <p className="text-stone-500">Nothing here yet. Write something on the Today page.</p>
      ) : (
        <ul className="divide-y divide-stone-200 dark:divide-stone-800" data-testid="piece-list">
          {pieces.map((p) => (
            <li key={p.id} className="py-3">
              <div className="font-medium">{p.title}</div>
              <div className="text-sm text-stone-500">
                {p.modeId} · {new Date(p.createdAt).toLocaleString()}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
