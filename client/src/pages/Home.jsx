import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Home() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="max-w-5xl mx-auto px-4 py-16 md:py-24">
      <p className="text-accent font-medium text-sm uppercase tracking-wide mb-3">
        Lab reports · AI video lessons (primary &amp; high school) · Projects
      </p>
      <h1 className="font-display text-4xl md:text-5xl font-bold text-ink tracking-tight max-w-2xl">
        Structured academic reports, generated with care for your data.
      </h1>
      <p className="mt-6 text-lg text-slate-600 max-w-xl leading-relaxed">
        SARG helps you turn experiment details into polished lab write-ups and study
        any science topic with slow, step-by-step AI lessons, on-screen visuals, and
        quizzes — built for primary and high school learners doing personal revision.
      </p>
      <div className="mt-10 flex flex-wrap gap-4">
        {isAuthenticated ? (
          <>
            <Link
              to="/dashboard"
              className="rounded-xl bg-accent px-6 py-3 text-white font-semibold hover:bg-accentDark shadow-lg shadow-teal-900/10"
            >
              Go to dashboard
            </Link>
            <Link
              to="/learn"
              className="rounded-xl bg-violet-600 px-6 py-3 text-white font-semibold hover:bg-violet-700 shadow-md"
            >
              Video learning
            </Link>
          </>
        ) : (
          <>
            <Link
              to="/register"
              className="rounded-xl bg-accent px-6 py-3 text-white font-semibold hover:bg-accentDark shadow-lg shadow-teal-900/10"
            >
              Create account
            </Link>
            <Link
              to="/login"
              className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold text-ink hover:bg-slate-50"
            >
              Log in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
