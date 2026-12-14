import { Vim } from "@replit/codemirror-vim";

/** What the Graphien ex commands do in the current screen. Missing = not available here. */
export interface EditorCommands {
  /** :w */
  save?: () => void | Promise<void>;
  /** :wq / :x (a string refuses, with the reason) */
  finish?: () => void | string;
  /** :q */
  quit?: () => void;
  /** :pause (a string refuses, with the reason) */
  pause?: () => void | string;
  /** :resume */
  resume?: () => void;
  /** :wc: text to show in the status bar */
  info?: () => string;
  /** :vocab: toggle the vocabulary sidebar */
  vocab?: () => void;
  /** :check: run the style checks */
  check?: () => void;
}

interface Target {
  commands: EditorCommands;
  notify: (message: string) => void;
  setRelativeNumbers: (on: boolean) => void;
  relativeNumbers: () => boolean;
  /** :focus and :typewriter */
  toggle: (option: EditorToggle) => void;
}

export type EditorToggle = "focus" | "typewriter";

// Vim's ex commands are global, so they act on whichever editor mounted last.
let target: Target | null = null;

export function bindVimTarget(t: Target): () => void {
  target = t;
  return () => {
    if (target === t) target = null;
  };
}

function command(run: (t: Target) => void, unavailable = "Not available here") {
  return () => {
    if (!target) return;
    try {
      run(target);
    } catch {
      target.notify(unavailable);
    }
  };
}

function call(t: Target, fn: (() => unknown) | undefined, done?: string) {
  if (!fn) return t.notify("Not available here");
  const result = fn();
  // A command can refuse with a reason (e.g. strict mode before the target).
  if (typeof result === "string") return t.notify(result);
  if (done) Promise.resolve(result).then(() => t.notify(done));
}

let registered = false;

/** Registers Graphien's ex commands once. See docs/features.md §9.1. */
export function registerVimCommands(): void {
  if (registered) return;
  registered = true;

  Vim.defineEx(
    "write",
    "w",
    command((t) => call(t, t.commands.save, "Saved")),
  );
  Vim.defineEx(
    "wq",
    "wq",
    command((t) => call(t, t.commands.finish)),
  );
  Vim.defineEx(
    "xit",
    "x",
    command((t) => call(t, t.commands.finish)),
  );
  Vim.defineEx(
    "quit",
    "q",
    command((t) => call(t, t.commands.quit)),
  );
  Vim.defineEx(
    "pause",
    "pa",
    command((t) => call(t, t.commands.pause, "Paused")),
  );
  Vim.defineEx(
    "resume",
    "res",
    command((t) => call(t, t.commands.resume, "Resumed")),
  );
  Vim.defineEx(
    "vocab",
    "voc",
    command((t) => call(t, t.commands.vocab)),
  );
  Vim.defineEx(
    "check",
    "che",
    command((t) => call(t, t.commands.check)),
  );
  Vim.defineEx(
    "wc",
    "wc",
    command((t) => t.notify(t.commands.info ? t.commands.info() : "Not available here")),
  );
  Vim.defineEx(
    "focus",
    "foc",
    command((t) => t.toggle("focus")),
  );
  Vim.defineEx(
    "typewriter",
    "ty",
    command((t) => t.toggle("typewriter")),
  );
  Vim.defineOption("relativenumber", false, "boolean", ["rnu"], (value?: boolean) => {
    if (value === undefined) return target?.relativeNumbers() ?? false;
    target?.setRelativeNumbers(value);
    return undefined;
  });
}

const MAP_LINE = /^(n|i|v)?(nore)?map\s+(\S+)\s+(.+)$/;
const CONTEXTS = { n: "normal", i: "insert", v: "visual" } as const;

export interface VimMapping {
  lhs: string;
  rhs: string;
  /** undefined = all modes, like vim's plain `map`. */
  context?: "normal" | "insert" | "visual";
  noremap: boolean;
}

/**
 * Reads the user's "vimrc" (map / nmap / imap / vmap and their noremap forms).
 * Blank lines and `"` comments are skipped; anything else unreadable goes in `errors`.
 */
export function parseVimrc(vimrc: string): { mappings: VimMapping[]; errors: string[] } {
  const mappings: VimMapping[] = [];
  const errors: string[] = [];
  for (const raw of vimrc.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith('"')) continue;
    const m = MAP_LINE.exec(line);
    if (!m) {
      errors.push(line);
      continue;
    }
    const [, mode, nore, lhs, rhs] = m;
    mappings.push({
      lhs: lhs!,
      rhs: rhs!.trim(),
      context: mode ? CONTEXTS[mode as keyof typeof CONTEXTS] : undefined,
      noremap: !!nore,
    });
  }
  return { mappings, errors };
}

/** Replaces all user mappings: prose j/k (display lines) plus the given mappings. */
export function applyVimMappings(displayLines: boolean, mappings: VimMapping[]): void {
  Vim.mapclear();
  if (displayLines) {
    for (const ctx of ["normal", "visual"]) {
      Vim.noremap("j", "gj", ctx);
      Vim.noremap("k", "gk", ctx);
    }
  }
  for (const m of mappings) {
    const ctx = m.context as string;
    if (m.noremap) Vim.noremap(m.lhs, m.rhs, ctx);
    else Vim.map(m.lhs, m.rhs, ctx);
  }
}
