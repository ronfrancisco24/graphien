import { useEffect, useState } from "react";
import { Link } from "react-router";
import { feedbackPatterns, type FeedbackPattern } from "../../data/repos/feedback";
import { getLesson } from "../../content/lessons";

/** A style lesson that helps with each kind of feedback, where one fits. */
const LESSON_FOR: Record<string, string> = {
  clarity: "omit-needless-words",
  pacing: "vary-sentence-length",
  voice: "strong-verbs",
  "word choice": "concrete-detail",
  grammar: "comma-splices",
  structure: "parallelism",
};

/** "Things to work on": feedback that keeps coming up across pieces. */
export function FeedbackPatterns() {
  const [patterns, setPatterns] = useState<FeedbackPattern[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    feedbackPatterns().then((p) => {
      if (!cancelled) setPatterns(p);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!patterns?.length) return null;
  return (
    <section aria-labelledby="patterns-heading" className="mb-10">
      <h2
        id="patterns-heading"
        className="mb-1 text-sm font-semibold tracking-wide text-stone-500 uppercase"
      >
        Things to work on
      </h2>
      <p className="mb-3 text-sm text-stone-500">
        Feedback that has come up on more than one piece.
      </p>
      <ul className="space-y-3" data-testid="feedback-patterns">
        {patterns.map((p) => {
          const lesson = getLesson(LESSON_FOR[p.category]);
          return (
            <li
              key={p.category}
              className="rounded border border-stone-200 p-3 text-sm dark:border-stone-800"
            >
              <div className="mb-1">
                <span className="font-medium capitalize">{p.category}</span>
                <span className="text-stone-500">
                  {" "}
                  · {p.pieces.length} pieces · {p.open} open
                </span>
              </div>
              <div className="text-stone-600 dark:text-stone-400">
                {p.pieces.map((piece, i) => (
                  <span key={piece.id}>
                    {i > 0 && ", "}
                    <Link to={`/library/${piece.id}`} className="hover:underline">
                      {piece.title}
                    </Link>
                  </span>
                ))}
              </div>
              {lesson && (
                <div className="mt-1">
                  Lesson that helps:{" "}
                  <Link
                    to="/lessons"
                    className="text-amber-700 hover:underline dark:text-amber-400"
                  >
                    {lesson.title}
                  </Link>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
