/** Small shared UI primitives. */

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  const styles = {
    primary:
      "bg-stone-900 text-white hover:bg-stone-700 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300",
    secondary:
      "border border-stone-300 hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800",
    ghost: "hover:bg-stone-100 dark:hover:bg-stone-800",
    danger:
      "border border-red-300 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950",
  }[variant];
  return (
    <button
      type="button"
      className={`rounded px-3 py-1.5 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none disabled:opacity-40 ${styles} ${className}`}
      {...props}
    />
  );
}

/** Input styles without a width, for inputs given their own (w-auto, w-20…). */
export const inputBase =
  "rounded border border-stone-300 bg-white px-2 py-1.5 text-sm focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none dark:border-stone-700 dark:bg-stone-900";
export const inputClass = `w-full ${inputBase}`;

export function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-4">
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}
