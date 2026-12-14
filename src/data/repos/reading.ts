import { getDb } from "../db";

export type ReadingType = "book" | "article" | "essay" | "guide" | "craft" | "other";
export type ReadingStatus = "want" | "reading" | "finished";

export interface Takeaway {
  id: string;
  text: string;
  pinned: boolean;
}

export interface ReadingEntry {
  id: string;
  title: string;
  author: string;
  type: ReadingType;
  status: ReadingStatus;
  url: string | null;
  notes: string;
  takeaways: Takeaway[];
  startedAt: string | null;
  finishedAt: string | null;
}

interface ReadingRow {
  id: string;
  title: string;
  author: string | null;
  type: ReadingType;
  status: ReadingStatus;
  url: string | null;
  notes: string | null;
  takeaways_json: string;
  started_at: string | null;
  finished_at: string | null;
}

const toEntry = (r: ReadingRow): ReadingEntry => ({
  id: r.id,
  title: r.title,
  author: r.author ?? "",
  type: r.type,
  status: r.status,
  url: r.url,
  notes: r.notes ?? "",
  takeaways: JSON.parse(r.takeaways_json) as Takeaway[],
  startedAt: r.started_at,
  finishedAt: r.finished_at,
});

export const READING_TYPES: Record<ReadingType, string> = {
  book: "Book",
  article: "Article",
  essay: "Essay",
  guide: "Writing guide",
  craft: "Craft book",
  other: "Other",
};

export interface NewReading {
  title: string;
  author?: string;
  type: ReadingType;
  status?: ReadingStatus;
  url?: string;
}

async function get(id: string): Promise<ReadingEntry | null> {
  const db = await getDb();
  const rows = await db.select<ReadingRow>(`SELECT * FROM reading WHERE id = $1`, [id]);
  return rows[0] ? toEntry(rows[0]) : null;
}

/** Adds an entry; the same title and author already on the list is returned instead. */
export async function addReading(input: NewReading): Promise<ReadingEntry> {
  const db = await getDb();
  const title = input.title.trim();
  if (!title) throw new Error("A title is required");
  const author = input.author?.trim() ?? "";
  const existing = await db.select<ReadingRow>(
    `SELECT * FROM reading WHERE lower(title) = lower($1) AND lower(COALESCE(author, '')) = lower($2)`,
    [title, author],
  );
  if (existing[0]) return toEntry(existing[0]);
  const id = crypto.randomUUID();
  const status = input.status ?? "want";
  const now = new Date().toISOString();
  await db.execute(
    `INSERT INTO reading (id, title, author, type, status, url, started_at, finished_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      id,
      title,
      author || null,
      input.type,
      status,
      input.url?.trim() || null,
      status === "want" ? null : now,
      status === "finished" ? now : null,
    ],
  );
  return (await get(id))!;
}

/** Reading now first, then want to read, then finished (most recent first). */
export async function listReading(): Promise<ReadingEntry[]> {
  const db = await getDb();
  const rows = await db.select<ReadingRow>(
    `SELECT * FROM reading
     ORDER BY CASE status WHEN 'reading' THEN 0 WHEN 'want' THEN 1 ELSE 2 END,
       finished_at DESC, title`,
  );
  return rows.map(toEntry);
}

export async function updateReading(
  id: string,
  changes: Partial<Pick<ReadingEntry, "status" | "notes" | "takeaways" | "url">>,
): Promise<ReadingEntry> {
  const db = await getDb();
  const entry = await get(id);
  if (!entry) throw new Error("Reading entry not found");
  const now = new Date().toISOString();
  const status = changes.status ?? entry.status;
  // Dates follow the status: starting sets started_at once, finishing sets finished_at.
  const startedAt = status === "want" ? null : (entry.startedAt ?? now);
  const finishedAt = status === "finished" ? (entry.finishedAt ?? now) : null;
  await db.execute(
    `UPDATE reading SET status = $1, notes = $2, takeaways_json = $3, url = $4,
       started_at = $5, finished_at = $6 WHERE id = $7`,
    [
      status,
      changes.notes ?? entry.notes,
      JSON.stringify(changes.takeaways ?? entry.takeaways),
      changes.url !== undefined ? changes.url : entry.url,
      startedAt,
      finishedAt,
      id,
    ],
  );
  return (await get(id))!;
}

export async function deleteReading(id: string): Promise<void> {
  const db = await getDb();
  await db.execute(`DELETE FROM reading WHERE id = $1`, [id]);
}

export interface PinnedTakeaway {
  text: string;
  source: string;
}

export async function pinnedTakeaways(): Promise<PinnedTakeaway[]> {
  return (await listReading()).flatMap((e) =>
    e.takeaways
      .filter((t) => t.pinned)
      .map((t) => ({ text: t.text, source: e.author ? `${e.title}, ${e.author}` : e.title })),
  );
}
