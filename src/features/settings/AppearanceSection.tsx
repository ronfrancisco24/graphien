import type { EditorFont, EditorWidth, Theme } from "../../data/repos/settings";
import { inputClass } from "../../components/ui";
import { useSetting } from "./useSetting";

function Select<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <label htmlFor={id} className="flex items-center gap-3 text-sm">
      <span className="w-28">{label}</span>
      <select
        id={id}
        className={`${inputClass} w-40`}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AppearanceSection() {
  const [theme, setTheme] = useSetting("appearance.theme");
  const [font, setFont] = useSetting("editor.font");
  const [width, setWidth] = useSetting("editor.width");
  const [size, setSize] = useSetting("editor.fontSize");

  return (
    <div className="flex flex-col gap-3">
      <Select<Theme>
        id="theme"
        label="Theme"
        value={theme}
        onChange={setTheme}
        options={[
          ["system", "System"],
          ["light", "Light"],
          ["dark", "Dark"],
          ["sepia", "Sepia"],
        ]}
      />
      <Select<EditorFont>
        id="font"
        label="Editor font"
        value={font}
        onChange={setFont}
        options={[
          ["serif", "Serif"],
          ["sans", "Sans-serif"],
          ["mono", "Monospace"],
        ]}
      />
      <Select<EditorWidth>
        id="width"
        label="Line width"
        value={width}
        onChange={setWidth}
        options={[
          ["narrow", "Narrow"],
          ["medium", "Medium"],
          ["wide", "Wide"],
        ]}
      />
      <label htmlFor="fontSize" className="flex items-center gap-3 text-sm">
        <span className="w-28">Text size</span>
        <input
          id="fontSize"
          type="range"
          min={14}
          max={24}
          value={size}
          onChange={(e) => setSize(Number(e.target.value))}
        />
        <span className="w-10 text-stone-500">{size}px</span>
      </label>
    </div>
  );
}
