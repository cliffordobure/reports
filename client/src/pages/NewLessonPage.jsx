import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { api } from "../api.js";

export default function NewLessonPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [topic, setTopic] = useState(() => location.state?.topic || "");
  const [educationLevel, setEducationLevel] = useState("highschool");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const lesson = await api.createLesson({ topic, educationLevel });
      navigate(`/learn/${lesson._id}/payment`, { replace: true });
    } catch (err) {
      const msg =
        err.data?.errors?.map((x) => x.msg).join("; ") || err.message;
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <h1 className="font-display text-2xl font-bold text-ink">New lesson</h1>
      <p className="text-slate-600 text-sm mt-2">
        Enter any science topic. You will get a step-by-step spoken lesson, visual
        aids, and a short quiz (KSh 75 when payments are enabled).
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        {error && (
          <div className="rounded-lg bg-red-50 text-red-800 text-sm px-3 py-2">{error}</div>
        )}
        <div>
          <label className="block text-sm font-medium text-slate-700">Topic</label>
          <input
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            required
            minLength={3}
            placeholder="e.g. Photosynthesis, Newton’s first law"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Level</label>
          <select
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
            value={educationLevel}
            onChange={(e) => setEducationLevel(e.target.value)}
          >
            <option value="primary">Primary school</option>
            <option value="highschool">High school</option>
          </select>
        </div>
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-violet-600 px-6 py-3 text-white font-semibold hover:bg-violet-700 disabled:opacity-60"
          >
            {loading ? "Saving…" : "Continue to payment"}
          </button>
          <Link
            to="/learn"
            className="rounded-xl border border-slate-300 px-6 py-3 font-medium text-slate-700 hover:bg-slate-50 self-center"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
