export function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className="h-2 w-full overflow-hidden rounded bg-stone-200 dark:bg-stone-800"
    >
      <div
        className={`h-full ${value >= max ? "bg-green-600" : "bg-amber-500"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
