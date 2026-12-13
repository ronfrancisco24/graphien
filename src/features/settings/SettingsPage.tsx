import { useSetting } from "./useSetting";

export function SettingsPage() {
  const [vim, setVim] = useSetting("editor.vim");

  return (
    <section className="mx-auto max-w-2xl p-8">
      <h1 className="mb-6 font-serif text-2xl font-semibold">Settings</h1>
      <h2 className="mb-2 text-sm font-semibold tracking-wide text-stone-500 uppercase">Editor</h2>
      <label className="flex items-center gap-3">
        <input type="checkbox" checked={vim} onChange={(e) => setVim(e.target.checked)} />
        <span>Vim mode</span>
      </label>
      <p className="mt-1 ml-7 text-sm text-stone-500">
        Normal, insert and visual modes with vim motions in the writing editor.
      </p>
    </section>
  );
}
