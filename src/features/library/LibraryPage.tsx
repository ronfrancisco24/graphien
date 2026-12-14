import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { listPieces, listTags, purgeTrash, TRASH_DAYS } from "../../data/repos/pieces";
import type { Piece } from "../../data/types";
import { getMode, MODES } from "../../content/modes";
import { inputBase, inputClass } from "../../components/ui";

export function LibraryPage() {
  const [params, setParams] = useSearchParams();
  // Filters live in state so controls update immediately; the URL mirrors them
  // so they survive going to a piece and back.
  const [filters, setFilters] = useState(() => ({
    q: params.get("q") ?? "",
    mode: params.get("mode") ?? "",
    tag: params.get("tag") ?? "",
    fav: params.get("fav") ?? "",
    trash: params.get("trash") ?? "",
  }));
  const query = filters.q;
  const modeId = filters.mode;
  const tag = filters.tag;
  const favorite = filters.fav === "1";
  const trashed = filters.trash === "1";

  function set(key: keyof typeof filters, value: string) {
    setFilters((f) => ({ ...f, [key]: value }));
  }

  useEffect(() => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) if (v) next.set(k, v);
    setParams(next, { replace: true });
  }, [filters, setParams]);

  const [pieces, setPieces] = useState<Piece[] | null>(null);
  const [tags, setTags] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await purgeTrash();
      const [list, allTags] = await Promise.all([
        listPieces({
          query,
          modeId: modeId || undefined,
          tag: tag || undefined,
          favorite,
          trashed,
        }),
        listTags(),
      ]);
      if (!cancelled) {
        setPieces(list);
        setTags(allTags);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [query, modeId, tag, favorite, trashed]);

  const filtered = !!(query || modeId || tag || favorite);

  return (
    <section className="mx-auto max-w-3xl p-8">
      <div className="mb-6 flex items-baseline gap-4">
        <h1 className="font-serif text-2xl font-semibold">{trashed ? "Trash" : "Library"}</h1>
        <button
          type="button"
          className="text-sm text-stone-500 underline-offset-2 hover:underline"
          onClick={() => set("trash", trashed ? "" : "1")}
        >
          {trashed ? "Back to library" : "Trash"}
        </button>
        <Link to="/projects" className="text-sm text-stone-500 hover:underline">
          Projects
        </Link>
      </div>

      {!trashed && (
        <div className="mb-6 flex flex-wrap gap-2" role="search">
          <input
            type="search"
            aria-label="Search"
            placeholder="Search your writing"
            className={`${inputClass} max-w-xs`}
            value={query}
            onChange={(e) => set("q", e.target.value)}
          />
          <select
            aria-label="Mode"
            className={`${inputBase} w-auto`}
            value={modeId}
            onChange={(e) => set("mode", e.target.value)}
          >
            <option value="">All modes</option>
            {MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Tag"
            className={`${inputBase} w-auto`}
            value={tag}
            onChange={(e) => set("tag", e.target.value)}
          >
            <option value="">All tags</option>
            {tags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1.5 text-sm">
            <input
              type="checkbox"
              checked={favorite}
              onChange={(e) => set("fav", e.target.checked ? "1" : "")}
            />
            Favorites
          </label>
        </div>
      )}

      {trashed && (
        <p className="mb-4 text-sm text-stone-500">
          Pieces here are deleted for good after {TRASH_DAYS} days.
        </p>
      )}

      {pieces === null ? null : pieces.length === 0 ? (
        <p className="text-stone-500">
          {trashed
            ? "The trash is empty."
            : filtered
              ? "Nothing matches."
              : "Nothing here yet. Write something on the Today page."}
        </p>
      ) : (
        <ul className="divide-y divide-stone-200 dark:divide-stone-800" data-testid="piece-list">
          {pieces.map((p) => (
            <li key={p.id} className="py-3">
              <Link
                to={`/library/${p.id}`}
                className="block rounded focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none"
              >
                <div className="flex items-center gap-2 font-medium">
                  {p.favorite && (
                    <span aria-label="Favorite" className="text-amber-500">
                      ★
                    </span>
                  )}
                  {p.title}
                </div>
                <div className="text-sm text-stone-500">
                  {getMode(p.modeId)?.name ?? p.modeId} · {p.wordCount} words ·{" "}
                  {new Date(p.updatedAt).toLocaleDateString()}
                  {p.tags.length > 0 && <> · {p.tags.map((t) => `#${t}`).join(" ")}</>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
