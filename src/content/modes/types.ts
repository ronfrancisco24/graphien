/** Practice mode definitions. See docs/features.md §2. Modes themselves arrive in Phase 1. */

export type ModeCategory = "creative" | "persuasive" | "expository" | "technical" | "personal";

export interface Prompt {
  id: string;
  text: string;
  audience?: string;
  purpose?: string;
}

export interface ReadingRef {
  title: string;
  author: string;
  url?: string;
}

export interface PracticeMode {
  id: string;
  name: string;
  description: string;
  category: ModeCategory;
  defaultMinutes: number;
  defaultWords: number;
  prompts: Prompt[];
  structureHint?: string;
  reviewChecklist: string[];
  modelTexts: ReadingRef[];
}
