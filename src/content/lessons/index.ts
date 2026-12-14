/** Short style lessons (docs/features.md §7). Content is data: add lessons here. */

export interface Lesson {
  id: string;
  title: string;
  /** One line, shown in the session sidebar. */
  rule: string;
  explanation: string;
  before: string;
  after: string;
  source: string;
  /** A prompt to practice the lesson. */
  exercise: string;
}

export const LESSONS: Lesson[] = [
  {
    id: "active-voice",
    title: "Prefer the active voice",
    rule: "Put the actor first: someone does something.",
    explanation:
      "In the passive, the doer of the action is hidden or pushed to the end. The active voice is usually shorter and clearer. Keep the passive when the actor is unknown or unimportant.",
    before: "The decision was made by the committee to delay the launch.",
    after: "The committee decided to delay the launch.",
    source: "Strunk & White, The Elements of Style, rule 14",
    exercise:
      "Describe a mistake that was made at work or school. Name who made it in every sentence.",
  },
  {
    id: "omit-needless-words",
    title: "Omit needless words",
    rule: "Cut every word that doesn't do work.",
    explanation:
      "Fillers (very, really, just), doubled phrases (each and every) and throat-clearing (it is important to note that) slow the reader down. A sentence should have no unnecessary words for the same reason a drawing should have no unnecessary lines.",
    before:
      "It is really important to note that the fact that he was late was basically due to the weather.",
    after: "He was late because of the weather.",
    source: "Strunk & White, The Elements of Style, rule 17",
    exercise: "Write 200 words, then cut it to 150 without losing a single idea.",
  },
  {
    id: "show-dont-tell",
    title: "Show, don't tell",
    rule: "Give the evidence and let the reader reach the feeling.",
    explanation:
      "Naming an emotion (she was nervous) asks the reader to take your word for it. Concrete action, detail and dialogue let them feel it themselves.",
    before: "She was nervous before the interview.",
    after:
      "She checked the time again, smoothed her skirt, and read the same line of her notes for the fourth time.",
    source: "Janet Burroway, Writing Fiction",
    exercise:
      "Write a scene where a character is angry without using the word angry or any synonym.",
  },
  {
    id: "vary-sentence-length",
    title: "Vary sentence length",
    rule: "Mix short sentences with long ones to set the rhythm.",
    explanation:
      "Sentences of the same length drone. A short sentence after long ones lands with force. A long one can carry the reader through a sequence or build tension.",
    before: "The rain started. We ran to the car. The doors were locked. Tom had the keys.",
    after:
      "The rain started as we crossed the field, and by the time we reached the car, soaked and laughing, we found the doors locked. Tom had the keys.",
    source: "Gary Provost, 100 Ways to Improve Your Writing",
    exercise: "Write a paragraph whose sentence lengths go 5, 20, 3, 30 words, then read it aloud.",
  },
  {
    id: "strong-verbs",
    title: "Use strong verbs",
    rule: "Let the verb carry the meaning instead of an adverb.",
    explanation:
      "A precise verb is shorter and more vivid than a weak verb propped up by an adverb. 'Walked slowly' becomes 'trudged', 'ambled' or 'shuffled', each with its own meaning.",
    before: "He walked slowly across the room and said quietly that he was leaving.",
    after: "He shuffled across the room and murmured that he was leaving.",
    source: "Stephen King, On Writing",
    exercise: "Describe a morning routine with no -ly adverbs and no forms of 'to be'.",
  },
  {
    id: "parallelism",
    title: "Keep parallel ideas parallel",
    rule: "Express similar ideas in the same grammatical form.",
    explanation:
      "Items in a list or a comparison should share a structure. Mismatched forms make the reader work to see the relationship.",
    before: "She likes hiking, to swim, and riding her bike.",
    after: "She likes hiking, swimming and cycling.",
    source: "Strunk & White, The Elements of Style, rule 19",
    exercise:
      "Argue for three changes in your town, each introduced with the same sentence structure.",
  },
  {
    id: "comma-splices",
    title: "Avoid comma splices",
    rule: "Don't join two full sentences with only a comma.",
    explanation:
      "Two independent clauses need a period, a semicolon, or a comma with a conjunction (and, but, so). A comma alone runs them together.",
    before: "The train was late, we missed the opening.",
    after: "The train was late, so we missed the opening.",
    source: "The Chicago Manual of Style, 6.22",
    exercise: "Write a fast-paced chase. Use short sentences and semicolons, and no comma splices.",
  },
  {
    id: "concrete-detail",
    title: "Be specific and concrete",
    rule: "Prefer the particular to the general.",
    explanation:
      "Abstract words (things, nice, a lot) give the reader nothing to picture. Specific nouns and numbers make writing credible and memorable.",
    before: "There were a lot of things on the table and it looked nice.",
    after: "Three pears, a chipped blue bowl and a pile of unopened letters crowded the table.",
    source: "Strunk & White, The Elements of Style, rule 16",
    exercise:
      "Describe your desk so precisely a stranger could pick it out of a photo of ten desks.",
  },
];

export const getLesson = (id: string | undefined) => LESSONS.find((l) => l.id === id);
