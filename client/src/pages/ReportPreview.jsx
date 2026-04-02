import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import { ApparatusDiagram, ProcedureDiagram } from "../components/LabReportDiagrams.jsx";

export default function ReportPreview() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await api.getReport(id);
        if (!cancelled) setReport(r);
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function generate() {
    setGenerating(true);
    setError("");
    try {
      const r = await api.generateReport(id);
      setReport(r);
    } catch (e) {
      if (e.status === 402) {
        setError("Payment required. Complete payment first.");
      } else {
        setError(e.message || "Generation failed");
      }
    } finally {
      setGenerating(false);
    }
  }

  async function downloadPdf() {
    setPdfLoading(true);
    setError("");
    try {
      await api.downloadReportPdf(id, report?.inputData?.experiment);
    } catch (e) {
      setError(e.message || "PDF download failed");
    } finally {
      setPdfLoading(false);
    }
  }

  if (error && !report) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <p className="text-red-600">{error}</p>
        <Link to="/dashboard" className="text-accent mt-4 inline-block">
          Dashboard
        </Link>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-slate-500">Loading…</div>
    );
  }

  const sections = report.generatedContent?.sections;
  const exp = report.inputData?.experiment;
  const student = report.inputData?.studentName;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Report</h1>
          <p className="text-slate-600 text-sm mt-1">Preview and download</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/reports/${id}/payment`}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Payment
          </Link>
          {!sections && (
            <button
              type="button"
              onClick={generate}
              disabled={generating}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accentDark disabled:opacity-60"
            >
              {generating ? "Generating…" : "Generate with AI"}
            </button>
          )}
          {sections && (
            <button
              type="button"
              onClick={downloadPdf}
              disabled={pdfLoading}
              className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {pdfLoading ? "Preparing PDF…" : "Download PDF"}
            </button>
          )}
          {sections && (
            <Link
              to="/learn/new"
              state={{ topic: report.inputData?.experiment || "" }}
              className="rounded-lg border border-violet-300 bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-800 hover:bg-violet-100"
            >
              Learn this concept
            </Link>
          )}
        </div>
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-8 sm:p-12 text-center shadow-sm min-h-[50vh] flex flex-col justify-center">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink leading-tight max-w-xl mx-auto">
          {exp}
        </h2>
        <p className="mt-6 text-lg text-slate-700">{student}</p>
      </div>

      {sections && (
        <article className="mt-12 prose prose-slate max-w-none">
          <section className="mt-10">
            <h2 className="font-display text-xl text-ink border-b border-slate-200 pb-2">
              1. Introduction
            </h2>
            <p className="mt-4 text-slate-700 leading-relaxed whitespace-pre-wrap">
              {sections.aim}
            </p>
          </section>

          <section className="mt-10">
            <h2 className="font-display text-xl text-ink border-b border-slate-200 pb-2">
              2. Apparatus and materials
            </h2>
            <p className="mt-4 text-slate-700 leading-relaxed whitespace-pre-wrap">
              {sections.apparatus}
            </p>
            <ApparatusDiagram />
          </section>

          <section className="mt-10">
            <h2 className="font-display text-xl text-ink border-b border-slate-200 pb-2">
              3. Procedure
            </h2>
            <p className="mt-4 text-slate-700 leading-relaxed whitespace-pre-wrap">
              {sections.procedure}
            </p>
            <ProcedureDiagram />
          </section>

          <section className="mt-10">
            <h2 className="font-display text-xl text-ink border-b border-slate-200 pb-2">
              4. Results
            </h2>
            <pre className="mt-4 whitespace-pre-wrap font-sans text-sm bg-slate-50 rounded-lg p-4 border border-slate-100 text-slate-800">
              {report.inputData?.results}
            </pre>
          </section>

          <section className="mt-10">
            <h2 className="font-display text-xl text-ink border-b border-slate-200 pb-2">
              5. Observations
            </h2>
            <pre className="mt-4 whitespace-pre-wrap font-sans text-sm bg-slate-50 rounded-lg p-4 border border-slate-100 text-slate-800">
              {report.inputData?.observations}
            </pre>
          </section>

          <section className="mt-10">
            <h2 className="font-display text-xl text-ink border-b border-slate-200 pb-2">
              6. Discussion
            </h2>
            <p className="mt-4 text-slate-700 leading-relaxed whitespace-pre-wrap">
              {sections.discussion}
            </p>
          </section>

          <section className="mt-10">
            <h2 className="font-display text-xl text-ink border-b border-slate-200 pb-2">
              7. Conclusion
            </h2>
            <p className="mt-4 text-slate-700 leading-relaxed whitespace-pre-wrap">
              {sections.conclusion}
            </p>
          </section>
        </article>
      )}
    </div>
  );
}
