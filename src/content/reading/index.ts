/** Curated starter reading list (docs/features.md §6). */
import type { ReadingType } from "../../data/repos/reading";

export interface StarterBook {
  title: string;
  author: string;
  type: ReadingType;
  why: string;
}

export const STARTER_READING: StarterBook[] = [
  {
    title: "The Elements of Style",
    author: "William Strunk Jr. & E. B. White",
    type: "guide",
    why: "The classic short rulebook: omit needless words, use the active voice.",
  },
  {
    title: "On Writing Well",
    author: "William Zinsser",
    type: "guide",
    why: "Clear nonfiction: simplicity, clutter, and writing for a reader.",
  },
  {
    title: "Several Short Sentences About Writing",
    author: "Verlyn Klinkenborg",
    type: "guide",
    why: "Builds prose one sentence at a time, and teaches you to hear each one.",
  },
  {
    title: "On Writing",
    author: "Stephen King",
    type: "craft",
    why: "A memoir of the craft: read a lot, write a lot, and cut 10%.",
  },
  {
    title: "Bird by Bird",
    author: "Anne Lamott",
    type: "craft",
    why: "Short assignments, shitty first drafts, and getting past perfectionism.",
  },
  {
    title: "Steering the Craft",
    author: "Ursula K. Le Guin",
    type: "craft",
    why: "Exercises on sound, sentence length, point of view and narrative.",
  },
  {
    title: "The Sense of Style",
    author: "Steven Pinker",
    type: "craft",
    why: "Why prose fails, from the curse of knowledge to tangled syntax.",
  },
];
