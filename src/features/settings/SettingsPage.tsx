import { useState } from "react";
import { parseVimrc } from "../../editor/vim";
import { useSetting } from "./useSetting";
import { DataSection } from "./DataSection";
import { AppearanceSection } from "./AppearanceSection";
import { DesktopSection } from "./DesktopSection";
import { ModesSection } from "./ModesSection";
import { isTauri } from "../../platform";

function Toggle({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="mb-4">
      <label className={`flex items-center gap-3 ${disabled ? "opacity-50" : ""}`}>
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span>{label}</span>
      </label>
      {hint && <p className="mt-1 ml-7 text-sm text-stone-500">{hint}</p>}
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-stone-500 uppercase">{title}</h2>
      {children}
    </section>
  );
}

function VimrcEditor() {
  const [saved, setSaved] = useSetting("editor.vimrc");
  const [text, setText] = useState<string | null>(null);
  const value = text ?? saved;
  const { errors } = parseVimrc(value);

  return (
    <div className="ml-7">
      <label htmlFor="vimrc" className="mb-1 block text-sm">
        Vim mappings
      </label>
      <textarea
        id="vimrc"
        value={value}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          if (text !== null) setSaved(text);
        }}
        rows={4}
        spellCheck={false}
        placeholder={'" one per line, e.g.\nimap jk <Esc>\nnnoremap H 0'}
        className="w-full max-w-md rounded border border-stone-300 bg-white p-2 font-mono text-sm dark:border-stone-700 dark:bg-stone-900"
      />
      <p className="text-sm text-stone-500">
        Supports map, nmap, imap, vmap and their noremap forms.
      </p>
      {errors.length > 0 && (
        <p className="text-sm text-red-600">Not understood: {errors.join(", ")}</p>
      )}
    </div>
  );
}

export function SettingsPage() {
  const [vim, setVim] = useSetting("editor.vim");
  const [displayLines, setDisplayLines] = useSetting("editor.vimDisplayLines");
  const [rnu, setRnu] = useSetting("editor.relativeNumbers");
  const [focusMode, setFocusMode] = useSetting("editor.focusMode");
  const [typewriter, setTypewriter] = useSetting("editor.typewriter");

  return (
    <div className="mx-auto max-w-2xl p-8">
      <h1 className="mb-8 font-serif text-2xl font-semibold">Settings</h1>
      <Section title="Appearance">
        <AppearanceSection />
      </Section>
      <Section title="Editor">
        <Toggle
          label="Vim mode"
          hint="Normal, insert and visual modes with vim motions in the writing editor."
          checked={vim}
          onChange={setVim}
        />
        <Toggle
          label="j/k move by visible line"
          hint="Wrapped paragraphs are one long line; this makes j and k behave like gj and gk."
          checked={displayLines}
          onChange={setDisplayLines}
          disabled={!vim}
        />
        <Toggle
          label="Relative line numbers"
          hint="Also :set rnu / :set nornu in the editor."
          checked={rnu}
          onChange={setRnu}
          disabled={!vim}
        />
        {vim && <VimrcEditor />}
        <Toggle
          label="Focus mode"
          hint="Dims everything but the paragraph you're writing. Also :focus in vim."
          checked={focusMode}
          onChange={setFocusMode}
        />
        <Toggle
          label="Typewriter scrolling"
          hint="Keeps the line you're writing in the middle of the screen. Also :typewriter in vim."
          checked={typewriter}
          onChange={setTypewriter}
        />
      </Section>
      {isTauri() && (
        <Section title="Desktop">
          <DesktopSection />
        </Section>
      )}
      <Section title="Practice modes">
        <ModesSection />
      </Section>
      <Section title="Data">
        <DataSection />
      </Section>
    </div>
  );
}
