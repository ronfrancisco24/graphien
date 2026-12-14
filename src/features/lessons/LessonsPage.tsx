import { useNavigate } from "react-router";
import { LESSONS } from "../../content/lessons";
import { Button } from "../../components/ui";

export function LessonsPage() {
  const navigate = useNavigate();
  return (
    <section className="mx-auto max-w-3xl p-8">
      <h1 className="mb-2 font-serif text-2xl font-semibold">Style lessons</h1>
      <p className="mb-8 text-sm text-stone-500">
        One idea at a time. Pick a lesson as the style focus of a session, and its rule stays beside
        your writing.
      </p>
      <div className="space-y-8">
        {LESSONS.map((l) => (
          <article key={l.id} aria-labelledby={`lesson-${l.id}`}>
            <h2 id={`lesson-${l.id}`} className="font-serif text-xl font-semibold">
              {l.title}
            </h2>
            <p className="mb-2 font-medium">{l.rule}</p>
            <p className="mb-3 text-stone-700 dark:text-stone-300">{l.explanation}</p>
            <div className="mb-3 grid gap-2 font-serif md:grid-cols-2">
              <p className="rounded bg-red-50 p-3 dark:bg-red-950/40">
                <span className="block font-sans text-xs text-stone-500">Before</span>
                {l.before}
              </p>
              <p className="rounded bg-green-50 p-3 dark:bg-green-950/40">
                <span className="block font-sans text-xs text-stone-500">After</span>
                {l.after}
              </p>
            </div>
            <p className="mb-3 text-sm">
              <span className="font-medium">Exercise:</span> {l.exercise}
            </p>
            <div className="flex items-center gap-4">
              <Button
                aria-label={`Practice ${l.title}`}
                onClick={() => navigate("/today", { state: { lessonId: l.id } })}
              >
                Practice this
              </Button>
              <span className="text-xs text-stone-500">Source: {l.source}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
