/** Curated vocabulary packs. See docs/features.md §4. */

export interface PackWord {
  word: string;
  partOfSpeech: string;
  definition: string;
  example: string;
}

export interface VocabPack {
  id: string;
  name: string;
  description: string;
  words: PackWord[];
}

export const PACKS: VocabPack[] = [
  {
    id: "precise-verbs",
    name: "Precise verbs",
    description: "Replace 'walk', 'look' and 'say' with verbs that carry more meaning.",
    words: [
      {
        word: "amble",
        partOfSpeech: "verb",
        definition: "to walk at a slow, relaxed pace",
        example: "They ambled along the river after dinner.",
      },
      {
        word: "scrutinize",
        partOfSpeech: "verb",
        definition: "to examine closely and thoroughly",
        example: "She scrutinized the contract before signing.",
      },
      {
        word: "murmur",
        partOfSpeech: "verb",
        definition: "to say something softly and indistinctly",
        example: "He murmured an apology.",
      },
      {
        word: "glean",
        partOfSpeech: "verb",
        definition: "to gather information bit by bit",
        example: "I gleaned a few facts from the old letters.",
      },
      {
        word: "falter",
        partOfSpeech: "verb",
        definition: "to lose strength or momentum; to hesitate",
        example: "Her voice faltered at the last line.",
      },
      {
        word: "relish",
        partOfSpeech: "verb",
        definition: "to enjoy greatly",
        example: "He relished the quiet of early mornings.",
      },
      {
        word: "trudge",
        partOfSpeech: "verb",
        definition: "to walk slowly and heavily, as if tired",
        example: "We trudged home through the snow.",
      },
      {
        word: "dispel",
        partOfSpeech: "verb",
        definition: "to make a doubt, feeling or belief disappear",
        example: "The data dispelled any doubt.",
      },
    ],
  },
  {
    id: "light",
    name: "Words for light",
    description: "Describe light more vividly than 'bright' and 'dark'.",
    words: [
      {
        word: "luminous",
        partOfSpeech: "adjective",
        definition: "full of or giving off light; glowing",
        example: "The luminous dial glowed in the dark.",
      },
      {
        word: "dappled",
        partOfSpeech: "adjective",
        definition: "marked with spots of light and shade",
        example: "Dappled sunlight fell through the leaves.",
      },
      {
        word: "gloaming",
        partOfSpeech: "noun",
        definition: "twilight; the soft light after sunset",
        example: "We walked home in the gloaming.",
      },
      {
        word: "incandescent",
        partOfSpeech: "adjective",
        definition: "glowing with heat; also, intensely emotional",
        example: "She was incandescent with rage.",
      },
      {
        word: "wan",
        partOfSpeech: "adjective",
        definition: "pale and weak",
        example: "A wan winter sun hung over the fields.",
      },
      {
        word: "shimmer",
        partOfSpeech: "verb",
        definition: "to shine with a soft, wavering light",
        example: "Heat shimmered above the road.",
      },
    ],
  },
  {
    id: "transitions",
    name: "Academic transitions",
    description: "Link ideas in essays and articles with precision.",
    words: [
      {
        word: "conversely",
        partOfSpeech: "adverb",
        definition: "introducing an idea that reverses the one before",
        example: "Conversely, smaller towns grew faster.",
      },
      {
        word: "notwithstanding",
        partOfSpeech: "preposition",
        definition: "in spite of",
        example: "Notwithstanding the delays, the project finished on budget.",
      },
      {
        word: "consequently",
        partOfSpeech: "adverb",
        definition: "as a result",
        example: "Sales fell; consequently, prices dropped.",
      },
      {
        word: "albeit",
        partOfSpeech: "conjunction",
        definition: "although",
        example: "It worked, albeit slowly.",
      },
      {
        word: "furthermore",
        partOfSpeech: "adverb",
        definition: "in addition; besides",
        example: "Furthermore, the method is cheaper.",
      },
      {
        word: "nonetheless",
        partOfSpeech: "adverb",
        definition: "in spite of that; however",
        example: "The plan was risky; nonetheless, they went ahead.",
      },
    ],
  },
  {
    id: "character",
    name: "Describing character",
    description: "Show personality with exact adjectives.",
    words: [
      {
        word: "taciturn",
        partOfSpeech: "adjective",
        definition: "saying little; reserved",
        example: "Her taciturn father rarely spoke at dinner.",
      },
      {
        word: "gregarious",
        partOfSpeech: "adjective",
        definition: "fond of company; sociable",
        example: "A gregarious host, he knew every guest's name.",
      },
      {
        word: "obstinate",
        partOfSpeech: "adjective",
        definition: "stubbornly refusing to change one's mind",
        example: "The obstinate child would not put on her coat.",
      },
      {
        word: "magnanimous",
        partOfSpeech: "adjective",
        definition: "generous or forgiving, especially to a rival",
        example: "She was magnanimous in victory.",
      },
      {
        word: "fastidious",
        partOfSpeech: "adjective",
        definition: "very attentive to accuracy and detail",
        example: "A fastidious editor, he checked every comma.",
      },
      {
        word: "wry",
        partOfSpeech: "adjective",
        definition: "dryly or mockingly humorous",
        example: "She gave a wry smile.",
      },
    ],
  },
];
