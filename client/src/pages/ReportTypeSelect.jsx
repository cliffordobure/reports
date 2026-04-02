import { Link } from "react-router-dom";

export default function ReportTypeSelect() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <h1 className="font-display text-2xl font-bold text-ink">New report</h1>
      <p className="text-slate-600 mt-2 text-sm">Choose a type (MVP: Chemistry lab only)</p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <Link
          to="/reports/new/lab-chemistry"
          className="rounded-2xl border-2 border-accent bg-white p-6 hover:shadow-md transition"
        >
          <h2 className="font-display font-semibold text-lg text-ink">Lab report</h2>
          <p className="text-accent text-sm font-medium mt-1">Chemistry — available</p>
          <p className="text-slate-600 text-sm mt-3">
            Standard or school-specific format. AI expands aim, apparatus, procedure,
            discussion, and conclusion while keeping your results intact.
          </p>
        </Link>
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-6 opacity-75">
          <h2 className="font-display font-semibold text-lg text-slate-700">
            Project report
          </h2>
          <p className="text-slate-500 text-sm mt-1">Phase 3</p>
          <p className="text-slate-500 text-sm mt-3">
            APA, MLA, Harvard, IEEE — coming in your roadmap.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-6 opacity-75 sm:col-span-2">
          <h2 className="font-display font-semibold text-lg text-slate-700">
            Attachment / internship
          </h2>
          <p className="text-slate-500 text-sm mt-1">Phase 4</p>
          <p className="text-slate-500 text-sm mt-3">
            Weekly logs, daily logs, summary reports — planned next.
          </p>
        </div>
      </div>
    </div>
  );
}
