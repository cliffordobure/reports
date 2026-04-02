import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

const levelLabel = { primary: "Primary", highschool: "High school" };

export default function LearnDashboard() {
  const [lessons, setLessons] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.listLessons();
        if (!cancelled) setLessons(data);
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Video learning</h1>
          <p className="text-slate-600 text-sm mt-1">
            AI lessons for primary and high school science — study at your own pace.
          </p>
        </div>
        <Link
          to="/learn/new"
          className="inline-flex justify-center rounded-xl bg-violet-600 px-5 py-2.5 text-white font-semibold hover:bg-violet-700 shadow-md"
        >
          New lesson
        </Link>
      </div>

      {error && <p className="mt-6 text-red-600 text-sm">{error}</p>}
      {loading ? (
        <p className="mt-10 text-slate-500">Loading…</p>
      ) : lessons.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-slate-600">No lessons yet.</p>
          <Link
            to="/learn/new"
            className="inline-block mt-4 text-violet-600 font-semibold hover:underline"
          >
            Start your first topic
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {lessons.map((ls) => (
            <li key={ls._id}>
              <Link
                to={
                  ls.generationStatus === "complete"
                    ? `/learn/${ls._id}/play`
                    : ls.paymentStatus === "success"
                      ? `/learn/${ls._id}/play`
                      : `/learn/${ls._id}/payment`
                }
                className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-violet-300 hover:shadow-sm transition"
              >
                <div className="flex justify-between gap-2">
                  <span className="font-medium text-ink">{ls.topic}</span>
                  <span className="text-xs text-slate-500 shrink-0 capitalize">
                    {levelLabel[ls.educationLevel] || ls.educationLevel}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  {ls.paymentStatus !== "success" && "Payment required · "}
                  {ls.generationStatus === "complete"
                    ? "Ready to play"
                    : ls.generationStatus === "pending"
                      ? "Generating…"
                      : ls.generationStatus === "failed"
                        ? "Generation failed — open to retry"
                        : ls.paymentStatus === "success"
                          ? "Tap to generate or continue"
                          : "Pay to unlock"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
