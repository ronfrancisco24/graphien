import { expect, it, vi } from "vitest";
import { lookUp, NotFoundError, parseEntries } from "./dictionary";

const sample = [
  {
    meanings: [
      {
        partOfSpeech: "adjective",
        definitions: [
          { definition: "Emitting light; glowing brightly.", example: "a luminous dial" },
          { definition: "Brightly illuminated." },
          { definition: "Third, skipped." },
        ],
      },
      {
        partOfSpeech: "noun",
        definitions: [{ definition: "" }, { definition: "A thing that glows." }],
      },
    ],
  },
];

it("parses the first senses per part of speech", () => {
  expect(parseEntries(sample)).toEqual([
    {
      partOfSpeech: "adjective",
      definition: "Emitting light; glowing brightly.",
      example: "a luminous dial",
    },
    { partOfSpeech: "adjective", definition: "Brightly illuminated." },
    { partOfSpeech: "noun", definition: "A thing that glows." },
  ]);
  expect(parseEntries(sample, 1)).toHaveLength(1);
});

it("sends only the single word, and reports unknown words", async () => {
  const fetchImpl = vi.fn(
    async () => new Response(JSON.stringify(sample)),
  ) as unknown as typeof fetch;
  await lookUp(" Luminous ", fetchImpl);
  expect(fetchImpl).toHaveBeenCalledWith(
    "https://api.dictionaryapi.dev/api/v2/entries/en/luminous",
  );

  const missing = vi.fn(async () => new Response("[]", { status: 404 })) as unknown as typeof fetch;
  await expect(lookUp("qwzxv", missing)).rejects.toBeInstanceOf(NotFoundError);
  await expect(lookUp("two words", fetchImpl)).rejects.toBeInstanceOf(NotFoundError);
  expect(fetchImpl).toHaveBeenCalledTimes(1);
});
