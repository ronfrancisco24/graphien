export function Placeholder({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-2xl p-8">
      <h1 className="mb-2 font-serif text-2xl font-semibold">{title}</h1>
      <p className="text-stone-600 dark:text-stone-400">{children}</p>
    </section>
  );
}
