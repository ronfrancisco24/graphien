import { getDb, type Statement } from "../db";
import { PACKS } from "../../content/vocab";
import { nextReview, statusFor, type VocabStatus } from "../../lib/spacedReview";

export interface VocabSource {
  kind: "manual" | "pack" | "reading";
  ref?: string;
}

export interface VocabWord {
  id: string;
  word: string;
  definition: string;
  partOfSpeech: string;
  example: string;
  source: VocabSource;
  status: VocabStatus;
  nextReviewAt: string | null;
  intervalDays: number;
  usageCount: number;
  naturalCount: number;
}

interface VocabRow {
  id: string;
  word: string;
  definition: string | null;
  part_of_speech: string | null;
  example: string | null;
  source_json: string | null;
  status: VocabStatus;
  next_review_at: string | null;
  interval_days: number;
  usage_count: number;
  natural_count: number | null;
}

const toWord = (r: VocabRow): VocabWord => ({
  id: r.id,
  word: r.word,
  definition: r.definition ?? "",
  partOfSpeech: r.part_of_speech ?? "",
  example: r.example ?? "",
  source: r.source_json ? (JSON.parse(r.source_json) as VocabSource) : { kind: "manual" },
  status: r.status,
  nextReviewAt: r.next_review_at,
  intervalDays: r.interval_days,
  usageCount: r.usage_count,
  naturalCount: r.natural_count ?? 0,
});

const SELECT = `
  SELECT v.*,
    (SELECT COUNT(*) FROM vocab_usages u WHERE u.vocab_id = v.id) AS usage_count,
    (SELECT SUM(u.natural) FROM vocab_usages u WHERE u.vocab_id = v.id) AS natural_count
  FROM vocab v`;

export interface NewWord {
  word: string;
  definition?: string;
  partOfSpeech?: string;
  example?: string;
  source?: VocabSource;
}

export const normalizeWord = (w: string) => w.trim().toLowerCase();

/** Adds a word; if it's already in the bank, returns the existing one. */
export async function addWord(input: NewWord): Promise<VocabWord> {
  const db = await getDb();
  const word = normalizeWord(input.word);
  if (!word) throw new Error("A word is required");
  await db.execute(
    `INSERT INTO vocab (id, word, definition, part_of_speech, example, source_json)
     VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT(word) DO NOTHING`,
    [
      crypto.randomUUID(),
      word,
      input.definition?.trim() || null,
      input.partOfSpeech?.trim() || null,
      input.example?.trim() || null,
      JSON.stringify(input.source ?? { kind: "manual" }),
    ],
  );
  const rows = await db.select<VocabRow>(`${SELECT} WHERE v.word = $1`, [word]);
  return toWord(rows[0]!);
}

/** Adds a curated pack's words that aren't in the bank yet. Returns how many were added. */
export async function addPack(packId: string): Promise<number> {
  const pack = PACKS.find((p) => p.id === packId);
  if (!pack) throw new Error(`Unknown pack ${packId}`);
  const db = await getDb();
  const before = await countWords();
  await db.batch(
    pack.words.map((w) => ({
      sql: `INSERT INTO vocab (id, word, definition, part_of_speech, example, source_json)
            VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT(word) DO NOTHING`,
      params: [
        crypto.randomUUID(),
        normalizeWord(w.word),
        w.definition,
        w.partOfSpeech,
        w.example,
        JSON.stringify({ kind: "pack", ref: pack.id }),
      ],
    })),
  );
  return (await countWords()) - before;
}

async function countWords(): Promise<number> {
  const db = await getDb();
  return (await db.select<{ n: number }>(`SELECT COUNT(*) AS n FROM vocab`))[0]!.n;
}

export async function listWords(filter: { status?: VocabStatus } = {}): Promise<VocabWord[]> {
  const db = await getDb();
  const rows = filter.status
    ? await db.select<VocabRow>(`${SELECT} WHERE v.status = $1 ORDER BY v.word`, [filter.status])
    : await db.select<VocabRow>(`${SELECT} ORDER BY v.word`);
  return rows.map(toWord);
}

export async function getWords(ids: string[]): Promise<VocabWord[]> {
  if (ids.length === 0) return [];
  const db = await getDb();
  const rows = await db.select<VocabRow>(
    `${SELECT} WHERE v.id IN (${ids.map((_, i) => `$${i + 1}`).join(", ")})`,
    ids,
  );
  const byId = new Map(rows.map((r) => [r.id, toWord(r)]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

/** Words to practice now: never used, or due for review. Confident words come last. */
export async function wordsDue(limit = 3, now = new Date()): Promise<VocabWord[]> {
  const db = await getDb();
  const rows = await db.select<VocabRow>(
    `${SELECT} WHERE v.next_review_at IS NULL OR v.next_review_at <= $1
     ORDER BY v.status = 'confident', v.next_review_at IS NOT NULL, v.next_review_at, random()
     LIMIT $2`,
    [now.toISOString(), limit],
  );
  return rows.map(toWord);
}

export async function updateWord(
  id: string,
  changes: Partial<Pick<VocabWord, "definition" | "partOfSpeech" | "example">>,
): Promise<void> {
  const db = await getDb();
  await db.execute(
    `UPDATE vocab SET definition = COALESCE($1, definition), part_of_speech = COALESCE($2, part_of_speech),
       example = COALESCE($3, example) WHERE id = $4`,
    [changes.definition ?? null, changes.partOfSpeech ?? null, changes.example ?? null, id],
  );
}

export async function deleteWord(id: string): Promise<void> {
  const db = await getDb();
  await db.execute(`DELETE FROM vocab WHERE id = $1`, [id]);
}

export interface UsageResult {
  word: VocabWord;
  natural: boolean;
}

/** Records uses of target words in a piece and reschedules them. For db.batch. */
export function usageStatements(
  results: UsageResult[],
  ids: { pieceId: string; revisionId: string },
  now: Date,
): Statement[] {
  return results.flatMap(({ word, natural }) => {
    const { intervalDays, nextReviewAt } = nextReview(word.intervalDays, natural, now);
    const status = statusFor(word.usageCount + 1, word.naturalCount + (natural ? 1 : 0));
    return [
      {
        sql: `INSERT INTO vocab_usages (vocab_id, piece_id, revision_id, natural, at) VALUES ($1, $2, $3, $4, $5)`,
        params: [word.id, ids.pieceId, ids.revisionId, natural ? 1 : 0, now.toISOString()],
      },
      {
        sql: `UPDATE vocab SET interval_days = $1, next_review_at = $2, status = $3 WHERE id = $4`,
        params: [intervalDays, nextReviewAt, status, word.id],
      },
    ];
  });
}
