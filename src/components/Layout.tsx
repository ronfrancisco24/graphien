import { NavLink, Outlet } from "react-router";
import { useAppearance } from "../features/settings/useAppearance";

const NAV = [
  { to: "/today", label: "Today" },
  { to: "/library", label: "Library" },
  { to: "/vocabulary", label: "Vocabulary" },
  { to: "/reading", label: "Reading" },
  { to: "/lessons", label: "Lessons" },
  { to: "/goals", label: "Goals" },
  { to: "/settings", label: "Settings" },
];

export function Layout() {
  useAppearance();
  return (
    <div className="flex h-full">
      <nav
        aria-label="Main"
        className="flex w-44 shrink-0 flex-col gap-1 border-r border-stone-200 p-3 dark:border-stone-800"
      >
        <div className="mb-4 px-2 font-serif text-xl font-semibold">Graphien</div>
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `rounded px-2 py-1.5 text-sm focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none ${
                isActive
                  ? "bg-stone-200 font-medium dark:bg-stone-800"
                  : "text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-900"
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <main className="min-w-0 flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
