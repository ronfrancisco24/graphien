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

export const MODES: PracticeMode[] = [journal, essay, article, story, persuasive];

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
