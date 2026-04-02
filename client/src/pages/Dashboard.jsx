import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function Dashboard() {
  const [reports, setReports] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.listReports();
        if (!cancelled) setReports(data);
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
          <h1 className="font-display text-2xl font-bold text-ink">Dashboard</h1>
          <p className="text-slate-600 text-sm mt-1">Your reports and drafts</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/learn"
            className="inline-flex justify-center rounded-xl bg-violet-600 px-5 py-2.5 text-white font-semibold hover:bg-violet-700"
          >
            Video learning
          </Link>
          <Link
            to="/reports/new"
            className="inline-flex justify-center rounded-xl bg-accent px-5 py-2.5 text-white font-semibold hover:bg-accentDark"
          >
            New report
          </Link>
        </div>
      </div>

      {error && (
        <p className="mt-6 text-red-600 text-sm">{error}</p>
      )}
      {loading ? (
        <p className="mt-10 text-slate-500">Loading…</p>
      ) : reports.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-slate-600">No reports yet.</p>
          <Link
            to="/reports/new"
            className="inline-block mt-4 text-accent font-semibold hover:underline"
          >
            Create your first Chemistry lab report
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {reports.map((r) => (
            <li key={r._id}>
              <Link
                to={`/reports/${r._id}`}
                className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-accent/40 hover:shadow-sm transition"
              >
                <div className="flex justify-between gap-2">
                  <span className="font-medium text-ink capitalize">
                    {r.type} — {r.subject || "—"}
                  </span>
                  <span className="text-xs text-slate-500 shrink-0">
                    {r.paymentStatus === "success" ? "Paid" : r.paymentStatus}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1 truncate">
                  {r.inputData?.experiment || "Untitled"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
