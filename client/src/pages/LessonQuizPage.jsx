import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";

export default function LessonQuizPage() {
  const { id } = useParams();
  const [lesson, setLesson] = useState(null);
  const [answers, setAnswers] = useState({});
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const l = await api.getLesson(id);
        if (!cancelled) setLesson(l);
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function onSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const r = await api.submitLessonQuiz(id, answers);
      setResult(r);
    } catch (e) {
      setError(e.message || "Submit failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (error && !lesson) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <p className="text-red-600">{error}</p>
        <Link to="/learn" className="text-violet-600 mt-4 inline-block">
          Back
        </Link>
      </div>
    );
  }

  if (!lesson) {
    return <div className="max-w-xl mx-auto px-4 py-16 text-slate-500">Loading…</div>;
  }

  if (lesson.generationStatus !== "complete") {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <p className="text-slate-600">Finish the lesson first.</p>
        <Link to={`/learn/${id}/play`} className="text-violet-600 mt-4 inline-block font-medium">
          Go to lesson
        </Link>
      </div>
    );
  }

  const questions = lesson.questions || [];

  if (result) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <h1 className="font-display text-2xl font-bold text-ink">Quiz results</h1>
        <p className="mt-4 text-lg text-slate-700">
          Score: <strong>{result.score}</strong> / {result.maxScore}
        </p>
        <ul className="mt-8 space-y-4">
          {result.breakdown?.map((row) => (
            <li
              key={row.id}
              className={`rounded-xl border p-4 ${row.correct ? "border-teal-200 bg-teal-50/50" : "border-amber-200 bg-amber-50/50"}`}
            >
              <p className="text-sm font-medium text-ink">
                {row.correct ? "Correct" : "Incorrect"} · {row.id}
              </p>
              <p className="text-xs text-slate-600 mt-1">Your answer: {row.yourAnswer || "—"}</p>
              {!row.correct && (
                <p className="text-xs text-slate-700 mt-1">Expected: {row.correctAnswer}</p>
              )}
              {row.explanation && (
                <p className="text-sm text-slate-600 mt-2">{row.explanation}</p>
              )}
            </li>
          ))}
        </ul>
        <Link
          to={`/learn/${id}/play`}
          className="inline-block mt-8 text-violet-600 font-medium hover:underline"
        >
          ← Back to lesson
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="font-display text-2xl font-bold text-ink">Quiz</h1>
      <p className="text-slate-600 text-sm mt-1">{lesson.topic}</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-8">
        {error && <p className="text-sm text-red-600">{error}</p>}
        {questions.map((q) => (
          <div key={q.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="font-medium text-ink">{q.question}</p>
            {q.type === "mcq" ? (
              <ul className="mt-3 space-y-2">
                {q.options?.map((opt) => (
                  <li key={opt}>
                    <label className="flex items-start gap-2 cursor-pointer text-sm">
                      <input
                        type="radio"
                        name={q.id}
                        value={opt}
                        checked={answers[q.id] === opt}
                        onChange={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                        className="mt-1"
                      />
                      <span>{opt}</span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : (
              <textarea
                className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm min-h-[80px]"
                value={answers[q.id] || ""}
                onChange={(e) =>
                  setAnswers((a) => ({ ...a, [q.id]: e.target.value }))
                }
                placeholder="Your answer"
              />
            )}
          </div>
        ))}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-violet-600 px-6 py-3 text-white font-semibold hover:bg-violet-700 disabled:opacity-60"
        >
          {submitting ? "Submitting…" : "Submit answers"}
        </button>
      </form>
    </div>
  );
}
