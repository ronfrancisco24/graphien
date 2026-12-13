import type { PracticeMode, Prompt } from "./types";

export type { PracticeMode, Prompt } from "./types";

const journal: PracticeMode = {
  id: "journal",
  name: "Journal",
  description: "Free, personal writing. Notice things, think on the page.",
  category: "personal",
  defaultMinutes: 15,
  defaultWords: 300,
  structureHint: "Free-form. Write what you notice, then what it makes you think.",
  prompts: [
    { id: "j1", text: "What did you notice today that you usually ignore?" },
    { id: "j2", text: "Describe the last hour in as much sensory detail as you can." },
    { id: "j3", text: "What are you avoiding right now, and why?" },
    { id: "j4", text: "Write about a conversation you keep replaying." },
    { id: "j5", text: "What changed your mind about something recently?" },
    { id: "j6", text: "Describe a place you go to think." },
  ],
  reviewChecklist: [
    "I wrote honestly rather than for an audience",
    "I included at least one concrete detail",
    "I followed a thought somewhere unexpected",
  ],
  modelTexts: [{ title: "The Journals of Sylvia Plath (excerpts)", author: "Sylvia Plath" }],
};

const essay: PracticeMode = {
  id: "essay",
  name: "Essay",
  description: "Make and support an argument or explore an idea with a clear thesis.",
  category: "expository",
  defaultMinutes: 25,
  defaultWords: 500,
  structureHint: "Hook → thesis → supporting points → conclusion.",
  prompts: [
    {
      id: "e1",
      text: "Is boredom useful?",
      audience: "Thoughtful general readers",
      purpose: "Argue a position",
    },
    {
      id: "e2",
      text: "What does it mean to be good at your job?",
      audience: "People early in their careers",
      purpose: "Explore an idea",
    },
    {
      id: "e3",
      text: "Should everyone learn to cook?",
      audience: "Busy adults",
      purpose: "Argue a position",
    },
    {
      id: "e4",
      text: "Why do people keep things they never use?",
      audience: "General readers",
      purpose: "Explain a behavior",
    },
    {
      id: "e5",
      text: "Is it better to be a specialist or a generalist?",
      audience: "Students choosing a path",
      purpose: "Weigh both sides",
    },
  ],
  reviewChecklist: [
    "The thesis is stated clearly near the start",
    "Each paragraph supports the thesis",
    "I used at least one concrete example or piece of evidence",
    "The conclusion says more than a summary",
  ],
  modelTexts: [
    { title: "Politics and the English Language", author: "George Orwell" },
    { title: "Goodbye to All That", author: "Joan Didion" },
  ],
};

const article: PracticeMode = {
  id: "article",
  name: "Article",
  description: "Inform readers clearly and engagingly, like a magazine or blog piece.",
  category: "expository",
  defaultMinutes: 25,
  defaultWords: 600,
  structureHint: "Headline → lede → nut graf (why it matters) → body → kicker.",
  prompts: [
    {
      id: "a1",
      text: "Explain a hobby to a curious beginner.",
      audience: "Curious beginners",
      purpose: "Inform and invite",
    },
    {
      id: "a2",
      text: "Profile a local place that deserves more attention.",
      audience: "Local readers",
      purpose: "Inform",
    },
    {
      id: "a3",
      text: "How does something you use every day actually work?",
      audience: "Non-experts",
      purpose: "Explain",
    },
    {
      id: "a4",
      text: "Write a guide to doing one small thing better.",
      audience: "Busy readers",
      purpose: "Teach",
    },
    {
      id: "a5",
      text: "Report on a trend you've noticed among people you know.",
      audience: "General readers",
      purpose: "Inform",
    },
  ],
  reviewChecklist: [
    "The lede makes a reader want to continue",
    "It's clear early on why this matters",
    "Jargon is explained or cut",
    "The ending leaves the reader with something",
  ],
  modelTexts: [{ title: "Consider the Lobster", author: "David Foster Wallace" }],
};

const story: PracticeMode = {
  id: "story",
  name: "Short story",
  description: "A scene or short story: character, want, obstacle, change.",
  category: "creative",
  defaultMinutes: 25,
  defaultWords: 500,
  structureHint: "A character wants something → an obstacle → a turn.",
  prompts: [
    { id: "s1", text: "A character finds a letter not meant for them." },
    { id: "s2", text: "Two strangers are stuck in an elevator. One of them is lying." },
    { id: "s3", text: "Someone returns to their childhood home after twenty years." },
    { id: "s4", text: "The last shift before the shop closes for good." },
    { id: "s5", text: "A small lie at breakfast grows out of control by dinner." },
    { id: "s6", text: "Write a scene where the weather is the antagonist." },
  ],
  reviewChecklist: [
    "The character wants something specific",
    "Something gets in the way",
    "Something changes by the end",
    "I showed more than I told",
  ],
  modelTexts: [
    { title: "Hills Like White Elephants", author: "Ernest Hemingway" },
    { title: "Cathedral", author: "Raymond Carver" },
  ],
};

const persuasive: PracticeMode = {
  id: "persuasive",
  name: "Persuasive",
  description: "Convince a specific reader to believe or do something.",
  category: "persuasive",
  defaultMinutes: 20,
  defaultWords: 400,
  structureHint: "Claim → evidence → counterargument and response → call to action.",
  prompts: [
    {
      id: "p1",
      text: "Convince your city to add one thing.",
      audience: "City council",
      purpose: "Persuade to act",
    },
    {
      id: "p2",
      text: "Persuade a friend to read your favorite book.",
      audience: "A skeptical friend",
      purpose: "Persuade",
    },
    {
      id: "p3",
      text: "Argue for a four-day work week at your workplace.",
      audience: "Your manager",
      purpose: "Persuade to act",
    },
    {
      id: "p4",
      text: "Make the case for an unpopular opinion you hold.",
      audience: "People who disagree",
      purpose: "Change minds",
    },
    {
      id: "p5",
      text: "Write a fundraising appeal for a cause you care about.",
      audience: "Potential donors",
      purpose: "Persuade to give",
    },
  ],
  reviewChecklist: [
    "The claim is clear",
    "Evidence fits this audience",
    "I addressed the strongest counterargument",
    "The call to action is specific",
  ],
  modelTexts: [{ title: "Letter from Birmingham Jail", author: "Martin Luther King Jr." }],
};

const bookChapter: PracticeMode = {
  id: "chapter",
  name: "Book chapter",
  description: "A chapter or scene for a longer work. Keep a book going over many sessions.",
  category: "creative",
  defaultMinutes: 45,
  defaultWords: 1000,
  structureHint: "Scene goal → conflict → a hook that pulls into the next chapter.",
  prompts: [
    { id: "c1", text: "Open a novel in a train station." },
    {
      id: "c2",
      text: "Write the chapter where your protagonist first refuses to do what's expected.",
    },
    { id: "c3", text: "Begin a chapter with a smell, and end it with a decision." },
    {
      id: "c4",
      text: "Write a chapter told entirely from the point of view of a minor character.",
    },
    { id: "c5", text: "The chapter after everything goes wrong." },
  ],
  reviewChecklist: [
    "The chapter has its own goal and conflict",
    "Something has changed by the end",
    "The last lines make me want the next chapter",
    "It's consistent with what came before",
  ],
  modelTexts: [
    { title: "Great Expectations (chapter 1)", author: "Charles Dickens" },
    { title: "The Old Man and the Sea", author: "Ernest Hemingway" },
  ],
};

const technical: PracticeMode = {
  id: "technical",
  name: "Technical",
  description: "Instructions, explanations and documentation a reader can act on.",
  category: "technical",
  defaultMinutes: 25,
  defaultWords: 500,
  structureHint: "Goal → prerequisites → numbered steps → what can go wrong.",
  prompts: [
    {
      id: "t1",
      text: "Write instructions for something you do every day.",
      audience: "Someone doing it for the first time",
      purpose: "Teach",
    },
    {
      id: "t2",
      text: "Document a tool or process you use at work or school.",
      audience: "A new colleague",
      purpose: "Onboard",
    },
    {
      id: "t3",
      text: "Explain how to fix a common problem with a household item.",
      audience: "Non-experts",
      purpose: "Troubleshoot",
    },
    {
      id: "t4",
      text: "Write a recipe so clear a beginner can't get it wrong.",
      audience: "Beginner cooks",
      purpose: "Instruct",
    },
    {
      id: "t5",
      text: "Explain a technical concept you know well without jargon.",
      audience: "A curious twelve-year-old",
      purpose: "Explain",
    },
  ],
  reviewChecklist: [
    "A reader could follow this without asking me anything",
    "Steps are in order and each does one thing",
    "Terms are defined or avoided",
    "I covered what to do when something goes wrong",
  ],
  modelTexts: [{ title: "Google developer documentation style guide", author: "Google" }],
};

const review: PracticeMode = {
  id: "review",
  name: "Review / critique",
  description: "Judge a book, film, place or idea, and back up the judgment.",
  category: "expository",
  defaultMinutes: 20,
  defaultWords: 400,
  structureHint: "What it is → your verdict → evidence → who it's for.",
  prompts: [
    {
      id: "r1",
      text: "Review the last thing you read.",
      audience: "Readers deciding whether to read it",
      purpose: "Recommend or warn",
    },
    {
      id: "r2",
      text: "Review a film you've seen more than once.",
      audience: "Film fans",
      purpose: "Evaluate",
    },
    {
      id: "r3",
      text: "Review a café, park or shop you know well.",
      audience: "Locals",
      purpose: "Recommend or warn",
    },
    {
      id: "r4",
      text: "Critique an argument you recently heard.",
      audience: "Thoughtful readers",
      purpose: "Evaluate",
    },
    {
      id: "r5",
      text: "Review an everyday object as if it were a work of art.",
      audience: "General readers",
      purpose: "Entertain",
    },
  ],
  reviewChecklist: [
    "My verdict is clear",
    "I gave specific evidence for it",
    "I was fair about weaknesses or strengths",
    "A reader knows whether it's for them",
  ],
  modelTexts: [{ title: "Collected film reviews", author: "Roger Ebert" }],
};

const letter: PracticeMode = {
  id: "letter",
  name: "Letter",
  description: "Write to one person. Voice and intimacy over structure.",
  category: "personal",
  defaultMinutes: 15,
  defaultWords: 300,
  structureHint: "Free-form. Write to one real (or imagined) reader.",
  prompts: [
    { id: "l1", text: "Write to your past self from five years ago." },
    { id: "l2", text: "Write a thank-you letter you never sent." },
    { id: "l3", text: "Write to someone you've lost touch with." },
    { id: "l4", text: "Write to your future self, to be opened in ten years." },
    { id: "l5", text: "Write a letter of advice to someone starting what you've finished." },
  ],
  reviewChecklist: [
    "It sounds like me talking to this person",
    "It includes something only they would understand",
    "It says the thing I actually wanted to say",
  ],
  modelTexts: [{ title: "Letters to a Young Poet", author: "Rainer Maria Rilke" }],
};

const poetry: PracticeMode = {
  id: "poetry",
  name: "Poetry",
  description: "Compression, image and sound. Every word earns its place.",
  category: "creative",
  defaultMinutes: 15,
  defaultWords: 150,
  structureHint: "Start from a concrete image; let line breaks do work.",
  prompts: [
    { id: "po1", text: "Describe rain without the word 'rain'." },
    { id: "po2", text: "Write a poem about a sound you heard today." },
    { id: "po3", text: "Write about a common object as if seeing it for the first time." },
    { id: "po4", text: "A poem in which every line begins with a verb." },
    { id: "po5", text: "Write about a place using only what it smells like." },
  ],
  reviewChecklist: [
    "There's at least one striking, concrete image",
    "I cut every word that wasn't needed",
    "I read it aloud and the sound works",
  ],
  modelTexts: [
    { title: "The Red Wheelbarrow", author: "William Carlos Williams" },
    { title: "Wild Geese", author: "Mary Oliver" },
  ],
};

const dialogue: PracticeMode = {
  id: "dialogue",
  name: "Dialogue",
  description: "A scene told mostly through what people say, and don't.",
  category: "creative",
  defaultMinutes: 20,
  defaultWords: 400,
  structureHint: "Two people, two wants, and subtext doing the work.",
  prompts: [
    { id: "d1", text: "Two people argue, but neither says what they mean." },
    { id: "d2", text: "A job interview where the interviewer is more nervous." },
    { id: "d3", text: "Siblings divide their parents' belongings." },
    { id: "d4", text: "A conversation between two people who used to be close." },
    { id: "d5", text: "Someone tries to apologize without admitting anything." },
  ],
  reviewChecklist: [
    "Each speaker sounds different",
    "The real conflict is under the words",
    "I cut small talk that doesn't move the scene",
  ],
  modelTexts: [{ title: "Hills Like White Elephants", author: "Ernest Hemingway" }],
};

/** Rewrites one of your own pieces; the setup screen picks the source piece. */
const rewrite: PracticeMode = {
  id: "rewrite",
  name: "Rewrite challenge",
  description: "Take one of your pieces and rewrite it in a new form or for a new reader.",
  category: "expository",
  defaultMinutes: 20,
  defaultWords: 400,
  structureHint: "Keep the core idea; change everything else.",
  prompts: [
    {
      id: "rw1",
      text: "Rewrite it for a ten-year-old.",
      audience: "A ten-year-old",
      purpose: "Explain simply",
    },
    { id: "rw2", text: "Rewrite it in half the words.", purpose: "Compress" },
    { id: "rw3", text: "Rewrite it as a short story." },
    { id: "rw4", text: "Rewrite it as a persuasive letter.", purpose: "Persuade" },
    { id: "rw5", text: "Rewrite it from the opposite point of view." },
  ],
  reviewChecklist: [
    "The core idea survived",
    "The new form or audience changed how I wrote it",
    "I learned something about the original",
  ],
  modelTexts: [{ title: "Exercises in Style", author: "Raymond Queneau" }],
};

export const MODES: PracticeMode[] = [
  journal,
  essay,
  article,
  story,
  persuasive,
  bookChapter,
  technical,
  review,
  letter,
  poetry,
  dialogue,
  rewrite,
];

export function getMode(id: string): PracticeMode | undefined {
  return MODES.find((m) => m.id === id);
}

/** Picks a random prompt from the mode, avoiding `excludeId` when there is a choice. */
export function pickPrompt(
  mode: PracticeMode,
  excludeId?: string,
  random: () => number = Math.random,
): Prompt {
  const pool =
    mode.prompts.length > 1 ? mode.prompts.filter((p) => p.id !== excludeId) : mode.prompts;
  const prompt = pool[Math.floor(random() * pool.length)];
  if (!prompt) throw new Error(`Mode ${mode.id} has no prompts`);
  return prompt;
}
