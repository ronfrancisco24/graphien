import { useEffect, useState } from "react";
import { useSetting } from "./useSetting";

const FONTS = {
  serif: 'ui-serif, Georgia, "Iowan Old Style", serif',
  sans: "ui-sans-serif, system-ui, sans-serif",
  mono: 'ui-monospace, "JetBrains Mono", Menlo, monospace',
};
const WIDTHS = { narrow: "34rem", medium: "42rem", wide: "56rem" };

function useSystemDark(): boolean {
  const [dark, setDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setDark(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return dark;
}

/** Applies theme and editor typography settings to the document. */
export function useAppearance(): void {
  const [theme] = useSetting("appearance.theme");
  const [font] = useSetting("editor.font");
  const [width] = useSetting("editor.width");
  const [size] = useSetting("editor.fontSize");
  const systemDark = useSystemDark();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark" || (theme === "system" && systemDark));
    root.classList.toggle("sepia", theme === "sepia");
    root.style.colorScheme = root.classList.contains("dark") ? "dark" : "light";
  }, [theme, systemDark]);

  useEffect(() => {
    const s = document.documentElement.style;
    s.setProperty("--editor-font", FONTS[font]);
    s.setProperty("--editor-width", WIDTHS[width]);
    s.setProperty("--editor-size", `${size}px`);
  }, [font, width, size]);
}
