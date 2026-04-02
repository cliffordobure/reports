import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";

export default function LabChemistryForm() {
  const navigate = useNavigate();
  const [format, setFormat] = useState("standard");
  const [experiment, setExperiment] = useState("");
  const [results, setResults] = useState("");
  const [observations, setObservations] = useState("");
  const [studentName, setStudentName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const report = await api.createLabChemistry({
        type: "lab",
        format,
        subject: "chemistry",
        experiment,
        results,
        observations,
        studentName,
      });
      navigate(`/reports/${report._id}/payment`, { replace: true });
    } catch (err) {
      const msg =
        err.data?.errors?.map((x) => x.msg).join("; ") || err.message;
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="font-display text-2xl font-bold text-ink">
        Chemistry lab report
      </h1>
      <p className="text-slate-600 text-sm mt-2">
        Your <strong>results</strong> and <strong>observations</strong> are stored exactly as you
        enter them and are not rewritten by the model.
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-6">
        {error && (
          <div className="rounded-lg bg-red-50 text-red-800 text-sm px-3 py-2">
            {error}
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-slate-700">Format</label>
          <select
            className="mt-1 w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 bg-white"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
          >
            <option value="standard">Standard</option>
            <option value="school-specific">School-specific</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">
            Student name
          </label>
          <input
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            required
            minLength={2}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">
            Experiment title
          </label>
          <input
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            value={experiment}
            onChange={(e) => setExperiment(e.target.value)}
            required
            minLength={3}
            placeholder="e.g. Acid–base titration"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Results</label>
          <textarea
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 min-h-[120px] font-mono text-sm"
            value={results}
            onChange={(e) => setResults(e.target.value)}
            required
            placeholder="Tables, numbers, titre values…"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">
            Observations
          </label>
          <textarea
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 min-h-[100px]"
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            required
            placeholder="Colour changes, endpoints, notes…"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-accent px-6 py-3 text-white font-semibold hover:bg-accentDark disabled:opacity-60"
        >
          {loading ? "Saving…" : "Continue to payment"}
        </button>
      </form>
    </div>
  );
}
