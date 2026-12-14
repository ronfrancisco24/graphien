# Features

Specs for each feature area. Priority tags: **[MVP]**, **[v1]**, **[later]**. Phases are in `roadmap.md`.

---

## 1. Session settings

What to write and how long to write it.

- **Practice mode** [MVP]: see §2. Defaults to the scheduler's suggestion.
- **Prompt** [MVP]: chosen from the mode's prompt pool, rerolled, or written by the user.
- **Constraint type** [MVP]: one of
  - *Time*: countdown timer (presets 5 / 10 / 15 / 25 / 45 / 60 min, or custom)
  - *Words*: target word count (presets 150 / 300 / 500 / 750 / 1000, or custom)
  - *Both*: whichever is reached first ends the session, or both must be met (user choice)
  - *Open*: no limit
- **Audience and purpose** [MVP]: two short fields pre-filled from the prompt and editable (principle 8).
- **Vocabulary words** [v1]: 0–5 target words (see §4).
- **Style focus** [v1]: optional lesson to apply, e.g. "Use active voice" (see §7).
- **Strict mode** [v1]: no backspace/delete, for free-writing; can't end early.
- **Saved presets** [v1]: e.g. "Morning pages: Journal, 15 min, open prompt".

### Timer behavior

- Shows remaining time; can be hidden for less pressure.
- Pause/resume, unless strict mode is on.
- When time is up: soft chime and banner. The user can keep writing ("overtime" is recorded) or finish.

---

## 2. Practice modes

Each mode is a data definition in `src/content/modes/`:

```ts
interface PracticeMode {
  id: string;               // "essay", "article", ...
  name: string;
  description: string;
  category: "creative" | "persuasive" | "expository" | "technical" | "personal";
  defaultMinutes: number;
  defaultWords: number;
  prompts: Prompt[];
  structureHint?: string;   // e.g. "Hook → thesis → 3 points → conclusion"
  reviewChecklist: string[];// self-review questions shown after writing
  modelTexts: ReadingRef[]; // examples to read (principle 1)
}
```

### Starter modes [MVP: first 5; v1: rest]

| Mode | Category | Example prompt | Structure hint |
|---|---|---|---|
| Journal | personal | "What did you notice today that you usually ignore?" | Free-form |
| Essay | expository | "Is boredom useful?" | Hook, thesis, arguments, conclusion |
| Article | expository | "Explain a hobby to a curious beginner." | Headline, lede, nut graf, body, kicker |
| Short story / scene | creative | "A character finds a letter not meant for them." | Want, obstacle, turn |
| Persuasive | persuasive | "Convince your city to add one thing." | Claim, evidence, counterargument, call to action |
| Book chapter | creative | Continue a running book project, or "Open a novel in a train station." | Scene goal, conflict, hook out |
| Technical | technical | "Write instructions for something you do daily." | Goal, prerequisites, steps, troubleshooting |
| Review / critique | expository | "Review the last thing you read." | Summary, judgment, evidence |
| Letter | personal | "Write to your past self from five years ago." | Free-form |
| Poetry | creative | "Describe rain without the word 'rain'." | Free-form |
| Dialogue | creative | "Two people argue, but neither says what they mean." | Subtext only |
| Rewrite challenge | any | Rewrite an old piece in a different mode or for a different audience | — |

### Mode rotation scheduler [v1]

Suggests today's mode so the user gets variety (principle 9):

- Weight modes by how long ago each was last used (least recent = most likely).
- Respect user preferences (favorite or excluded modes, weekly targets like "2 essays per week").
- Every ~7 sessions, suggest a **Revise** session on an older piece (principle 5).

### Long-form projects [v1]

Books and series need continuity. A **Project** groups pieces (e.g. chapters of a book). The session can be "continue project X", and the editor shows the previous piece's last paragraph for context.

---

## 3. Library, revisit and revise

Principle 5: nothing is ever "done".

- **Library view** [MVP]: list/grid of pieces with filters (mode, project, date, tag, word count) and full-text search.
- **Reader view** [MVP]: clean reading layout with metadata (prompt, mode, audience, time spent, words).
- **Edit later** [MVP]: open any piece in the editor. Saving creates a new **Revision** and keeps the original.
- **Revision history** [v1]: list of revisions with timestamps and word deltas; side-by-side or inline diff between any two.
- **Revise session** [v1]: a timed session whose goal is improving an existing piece. It shows the piece's open feedback items and its reflection notes.
- **Tags and favorites** [MVP]
- **Export** [MVP]: single piece or the whole library as Markdown or JSON; whole-library JSON backup and restore.
- **Delete** [MVP]: soft delete into Trash, recoverable for 30 days.

---

## 4. Vocabulary mode

Principle 6.

- **Word bank** [v1]: personal list of words, each with definition, part of speech, example sentence, source (where you found it) and mastery status: `new` → `practicing` → `confident`.
- **Adding words** [v1]: manually; from the reading log ("found while reading"); from curated packs in `src/content/vocab/` (e.g. "Precise verbs", "Words for light", "Academic transitions").
- **Using words in a session** [v1]:
  - Pick 1–5 target words, or let the app choose from words due for review.
  - The editor sidebar shows the targets with definitions; each is ticked off and highlighted when used (inflections count via simple stemming).
  - After the session, the user rates whether each usage felt natural. Repeated natural use moves a word toward `confident`.
- **Spaced review** [v1]: words resurface on an expanding schedule (1, 3, 7, 14, 30 days), adjusted by how the last usage went.
- **Vocabulary warm-up** [later]: a 2-minute drill: write one sentence per target word before the main session.
- **Overused words** [later]: flag words the user leans on across the library (e.g. "very", "really", "just") and suggest alternatives.
- **Dictionary lookup** [later]: optional online lookup (e.g. Free Dictionary API) to auto-fill definitions. Off by default and only sends the single word.

---

## 5. Goals and progress

Principles 2 and 10.

- **Streaks** [MVP]: consecutive days with at least one finished session. **Grace days**: 1 per 7 days by default (configurable), so one missed day doesn't reset the count.
- **Calendar heatmap** [MVP]: words per day.
- **Goals** [v1]: types:
  - Daily/weekly word count
  - Sessions per week
  - Mode variety (e.g. "try 4 different modes this month")
  - Project target (e.g. "Novel draft: 30,000 words by June 1")
  - Revision goal (e.g. "revise 2 old pieces per week")
- **Stats** [v1]: total words, average session length, words per minute, mode distribution, revisions per piece, vocabulary growth.
- **Reminders** [v1]: native desktop notification at a chosen time (see §10).

---

## 6. Reading log

Principles 1, 7 and 12.

- **Log entries** [v1]: title, author, type (`book`, `article`, `essay`, `writing guide`, `craft book`, `other`), status (`want`, `reading`, `finished`), notes, takeaways.
- **Takeaways** [v1]: short lessons ("Cut adverbs; use stronger verbs"). They can be pinned so one shows in the editor sidebar as a reminder.
- **Curated starter list** [v1] in `src/content/reading/`:
  - Writing guides: *The Elements of Style* (Strunk & White), *On Writing Well* (Zinsser), *Several Short Sentences About Writing* (Klinkenborg)
  - Craft books: *On Writing* (King), *Bird by Bird* (Lamott), *Steering the Craft* (Le Guin), *The Sense of Style* (Pinker)
- **Mode model texts** [v1]: each practice mode links to classic examples of its form.
- **Read-then-write** [later]: session option to paste or link a short passage, read it, then write in imitation of its style.

---

## 7. Grammar and style study

Principle 4.

- **Style lessons** [v1]: short cards in `src/content/lessons/`, each with a rule, a before/after example, a source citation, and an exercise prompt. Examples: active vs passive voice, concision, show vs tell, varying sentence length, strong verbs, parallelism, comma splices.
- **Style focus in sessions** [v1]: pick a lesson; its rule shows in the sidebar while writing; the reflection asks whether you applied it.
- **Style checks** [v1]: local heuristics run on demand (not while drafting, to avoid interrupting flow):
  - Likely passive voice
  - Adverb density (-ly words)
  - Very long sentences (> 35 words)
  - Filler words ("very", "really", "just", "that")
  - Repeated words within a short span
  - Readability score (Flesch–Kincaid)

  They are shown as suggestions, never automatic changes.

---

## 8. Feedback

Principles 3 and 11.

- **Self-review** [MVP]: after each session, the mode's checklist plus "Did this serve the audience and purpose?" and a free-text "What was hard?".
- **Share for feedback** [v1]: export a piece as a clean Markdown/PDF/HTML page to send to readers or a writing group. Paste received feedback back in as **feedback items**, attributed to the reader.
- **AI feedback** [v2, opt-in]: send a piece to the Claude API with the user's own key ("Get AI feedback" in a piece's Feedback section, shown only when turned on in Settings → Online services). The request includes the mode, prompt, audience, purpose and the style focus of the latest session on the piece, and asks for actionable critique (strengths, 3 priority improvements, one line-level example) as structured JSON. The user is shown exactly what will be sent before it goes; Cancel sends nothing. The 3 improvements and the line edit are stored as open feedback items with source `ai` and the model as author; strengths are shown but not stored, since there is nothing to address. Default model Claude Opus 5.5 (Sonnet 5.5 and Haiku 5.5 selectable); if the model declines, the API's server-side fallback retries on another model. Logic in `src/lib/aiFeedback.ts`.
- **Feedback items** [v1]: each item is a to-do attached to a piece: `open` → `addressed` / `dismissed`. Revise sessions show open items, and the revision that addressed an item is linked to it.
- **Feedback patterns** [later]: aggregate recurring feedback ("pacing" appears in 6 pieces) into a "things to work on" list.

---

## 9. Editor

- Distraction-free, full-screen option, adjustable font, width and theme (light/dark/sepia). [MVP]
- Plain text with light Markdown (headings, emphasis, lists). [MVP]
- Live word count, timer, and collapsible sidebar (prompt, audience/purpose, vocab targets, style focus, pinned takeaway). [MVP; sidebar contents grow with v1]
- Autosave every ~1s of idle and on blur/unload; crash recovery restores the in-progress draft. [MVP]
- Typewriter scrolling and focus mode (dim all but the current paragraph). [later]

### 9.1 Vim mode [MVP]

For fast movement between characters, words and sentences without the mouse. Built on CodeMirror 6 + `@replit/codemirror-vim`.

- **Toggle** in Settings → Editor, or with `:set vim` / `:set novim`. Off by default; the choice is remembered.
- **Modes**: Normal, Insert, Visual (char, line, block), Replace, with the current mode shown in the status bar and a block cursor in Normal mode.
- **Supported out of the box**: motions (`h j k l`, `w b e`, `W B E`, `0 ^ $`, `gg G`, `f F t T ; ,`, `%`, `{ }`, `( )` for sentences), operators (`d c y > <` and their text objects like `ciw`, `das`, `yap`, `ci"`), counts (`3w`, `d2w`), registers, `.` repeat, undo/redo (`u`, `Ctrl+r`), search (`/ ? n N *`), marks (`m`, `` ` ``), macros (`q`, `@`).
- **Line handling for prose**: soft-wrapped paragraphs are long single lines, so `j`/`k` move by **display line** by default (like `gj`/`gk`). This can be turned off in Settings.
- **Graphien ex commands**:

  | Command | Action |
  |---|---|
  | `:w` | Save now (draft during a session; new revision when editing a piece) |
  | `:wq` / `:x` | Finish the session and go to reflection |
  | `:q` | Leave the editor (asks first if there's unsaved work) |
  | `:pause` / `:resume` | Pause or resume the timer |
  | `:wc` | Flash word count and remaining target |
  | `:vocab` | Toggle the vocabulary sidebar |
  | `:check` | Run style checks on the current text |
  | `:focus` | Toggle focus mode |
  | `:set rnu` / `:set nornu` | Relative line numbers on/off |

- **User mappings**: a small "vimrc" text box in Settings accepts `map`, `nmap`, `imap`, `noremap` lines, e.g. `imap jk <Esc>`. They are applied on editor load.
- **Strict mode interaction**: in strict (no-deleting) sessions, deleting operators (`d`, `c`, `x`, `s`, `X`, `D`, `C`) and Backspace are blocked and show a brief notice. Motions still work. Change operators (`c`, `s`, `C`) delete nothing but still enter insert mode, since typing is allowed. The editor enforces this with one filter that rejects any change removing text, so cut, typing over a selection and undoing typed text are blocked too. `:wq` and `:pause` explain why they are refused.
- **Conflicts**: while vim mode is on, the app never captures `Esc`, `Ctrl+r`, `Ctrl+v` or `Ctrl+o`. App shortcuts use `Ctrl+Alt+…`.

---

## 10. Desktop companion

Graphien is a native desktop app (see `architecture.md`). Desktop-only behaviors:

- **Tray icon** [MVP]: shows today's status (written / not yet) and streak; menu: Start session, Open library, Quit.
- **Global hotkey** [MVP]: summons the window from anywhere; default `Ctrl+Alt+G`, configurable. A second hotkey (unset by default) jumps straight into a new session with the suggested mode.
- **Close to tray** [MVP]: closing the window keeps the app running in the tray (configurable).
- **Single instance** [MVP]: launching again focuses the running window.
- **Daily reminder** [v1]: native notification at a chosen time if you haven't written yet that day, while the app is running or in the tray. The notification plugin can't handle clicks on desktop, so the notification names the show shortcut instead of opening setup when clicked.
- **Launch at login** [v1], off by default. It starts the app hidden in the tray (`--hidden`).
- **Data folder** [MVP]: Settings shows where the database lives, with an "Open folder" button and automatic daily backups (last 7 kept).
- **Updates** [v2]: Settings → Desktop has "Check now" and an opt-in "Check for updates when Graphien starts" (off by default; a found update is announced by notification). Updates come from GitHub Releases, are verified against the public key built into the app, and restart the app after saving open work.
- **Markdown mirror** [later]: optionally write every piece as a `.md` file into a chosen folder (e.g. for git or another editor). Graphien's database stays the source of truth.

---

## 11. Settings

- Defaults: mode, constraint, durations, grace days, theme. [MVP]
- Editor: vim mode, display-line `j`/`k`, relative line numbers, vim mappings, font, width. [MVP]
- Desktop: global hotkey(s), close to tray, launch at login, reminder time. [MVP / v1]
- Data: export, import, wipe, open data folder. [MVP]
- Online services: dictionary lookup; AI feedback on/off, model, API key (stored in the OS keychain, never in the database). [v2]
