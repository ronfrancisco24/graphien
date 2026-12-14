/** Optional online lookup (Free Dictionary API). Sends only the word. docs/features.md §4. */

export interface DictionarySense {
  partOfSpeech: string;
  definition: string;
  example?: string;
}

interface ApiEntry {
  meanings?: {
    partOfSpeech?: string;
    definitions?: { definition?: string; example?: string }[];
  }[];
}

/** The first few senses from an API response, one or two per part of speech. */
export function parseEntries(entries: ApiEntry[], max = 4): DictionarySense[] {
  const out: DictionarySense[] = [];
  for (const entry of entries) {
    for (const m of entry.meanings ?? []) {
      for (const d of (m.definitions ?? []).slice(0, 2)) {
        if (!d.definition) continue;
        out.push({
          partOfSpeech: m.partOfSpeech ?? "",
          definition: d.definition,
          ...(d.example ? { example: d.example } : {}),
        });
        if (out.length >= max) return out;
      }
    }
  }
  return out;
}

export class NotFoundError extends Error {}

export async function lookUp(
  word: string,
  fetchImpl: typeof fetch = fetch,
): Promise<DictionarySense[]> {
  const w = word.trim().toLowerCase();
  if (!/^[\p{L}'-]+$/u.test(w)) throw new NotFoundError("Look up one word at a time");
  const res = await fetchImpl(
    `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`,
  );
  if (res.status === 404) throw new NotFoundError(`No entry for “${w}”`);
  if (!res.ok) throw new Error(`Dictionary error (${res.status})`);
  const senses = parseEntries((await res.json()) as ApiEntry[]);
  if (!senses.length) throw new NotFoundError(`No entry for “${w}”`);
  return senses;
}
