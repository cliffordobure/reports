/**
 * Lab report PDF: cover page (title + student), then sections with diagrams.
 */

function escapeHtml(s) {
  if (s == null) return "";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Generic titration / lab glassware (SVG). */
function diagramApparatusSvg() {
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" width="100%" height="auto" aria-hidden="true">
  <rect x="0" y="0" width="320" height="220" fill="#fafafa" stroke="#e2e8f0" stroke-width="1"/>
  <text x="160" y="22" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="#64748b">Figure 1 — Typical titration setup (illustrative)</text>
  <line x1="160" y1="40" x2="160" y2="175" stroke="#334155" stroke-width="2"/>
  <rect x="148" y="175" width="24" height="8" fill="#94a3b8" stroke="#334155"/>
  <path d="M 130 48 L 190 48 L 185 130 L 135 130 Z" fill="none" stroke="#0f766e" stroke-width="2"/>
  <line x1="160" y1="48" x2="160" y2="35" stroke="#0f766e" stroke-width="2"/>
  <rect x="152" y="28" width="16" height="8" rx="1" fill="#0d9488" stroke="#0f766e"/>
  <ellipse cx="160" cy="185" rx="38" ry="12" fill="none" stroke="#334155" stroke-width="2"/>
  <path d="M 122 185 L 122 200 Q 160 215 198 200 L 198 185" fill="#e0f2fe" stroke="#334155" stroke-width="2"/>
  <line x1="230" y1="60" x2="280" y2="60" stroke="#cbd5e1" stroke-width="4"/>
  <rect x="250" y="55" width="40" height="70" fill="#f1f5f9" stroke="#64748b" stroke-width="1"/>
  <text x="270" y="140" text-anchor="middle" font-size="9" fill="#64748b">Clamp &amp; stand</text>
</svg>`;
}

/** Simple procedure flow (SVG). */
function diagramProcedureSvg() {
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120" width="100%" height="auto" aria-hidden="true">
  <rect x="0" y="0" width="320" height="120" fill="#fafafa" stroke="#e2e8f0" stroke-width="1"/>
  <text x="160" y="18" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="#64748b">Figure 2 — Suggested workflow (illustrative)</text>
  <g font-family="system-ui,sans-serif" font-size="9" fill="#1e293b">
    <rect x="20" y="40" width="70" height="36" rx="4" fill="#ccfbf1" stroke="#0d9488"/>
    <text x="55" y="62" text-anchor="middle">Prepare</text>
    <path d="M 95 58 L 115 58" stroke="#334155" stroke-width="1" marker-end="url(#a)"/>
    <rect x="120" y="40" width="70" height="36" rx="4" fill="#e0f2fe" stroke="#0284c7"/>
    <text x="155" y="62" text-anchor="middle">Titrate</text>
    <path d="M 195 58 L 215 58" stroke="#334155" stroke-width="1"/>
    <rect x="220" y="40" width="80" height="36" rx="4" fill="#fef3c7" stroke="#d97706"/>
    <text x="260" y="62" text-anchor="middle">Record</text>
  </g>
  <defs><marker id="a" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#334155"/></marker></defs>
</svg>`;
}

export function buildLabReportHtml(report) {
  const input = report.inputData || {};
  const exp = escapeHtml(input.experiment || "Laboratory report");
  const student = escapeHtml(input.studentName || "");
  const results = escapeHtml(input.results || "");
  const observations = escapeHtml(input.observations || "");
  const sections = report.generatedContent?.sections || {};
  const aim = escapeHtml(sections.aim || "");
  const apparatus = escapeHtml(sections.apparatus || "");
  const procedure = escapeHtml(sections.procedure || "");
  const discussion = escapeHtml(sections.discussion || "");
  const conclusion = escapeHtml(sections.conclusion || "");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <style>
    * { box-sizing: border-box; }
    body { font-family: "Times New Roman", Times, serif; font-size: 11pt; line-height: 1.45; color: #0f172a; margin: 0; }
    .cover {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      page-break-after: always;
      padding: 2cm;
    }
    .cover h1 { font-size: 22pt; font-weight: 700; margin: 0 0 1.2cm 0; max-width: 14cm; line-height: 1.25; }
    .cover .student { font-size: 14pt; margin-top: 0.5cm; }
    .section { page-break-inside: avoid; margin-bottom: 1.2cm; }
    .section h2 {
      font-size: 13pt;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 0.2cm;
      margin: 0 0 0.4cm 0;
    }
    .section p, .block { margin: 0; white-space: pre-wrap; text-align: justify; }
    figure { margin: 0.5cm 0; text-align: center; page-break-inside: avoid; }
    figure svg { max-width: 100%; height: auto; display: block; margin: 0 auto; }
    figcaption { font-size: 9pt; color: #64748b; margin-top: 0.2cm; }
    .results-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 0.5cm;
      font-family: "Consolas", "Courier New", monospace;
      font-size: 10pt;
      white-space: pre-wrap;
    }
  </style>
</head>
<body>
  <div class="cover">
    <h1>${exp}</h1>
    <p class="student">${student}</p>
  </div>

  <div class="section">
    <h2>1. Introduction</h2>
    <p class="block">${aim || "—"}</p>
  </div>

  <div class="section">
    <h2>2. Apparatus and materials</h2>
    <p class="block">${apparatus || "—"}</p>
    <figure>
      ${diagramApparatusSvg()}
    </figure>
  </div>

  <div class="section">
    <h2>3. Procedure</h2>
    <p class="block">${procedure || "—"}</p>
    <figure>
      ${diagramProcedureSvg()}
    </figure>
  </div>

  <div class="section">
    <h2>4. Results</h2>
    <div class="results-box">${results || "—"}</div>
  </div>

  <div class="section">
    <h2>5. Observations</h2>
    <div class="results-box">${observations || "—"}</div>
  </div>

  <div class="section">
    <h2>6. Discussion</h2>
    <p class="block">${discussion || "—"}</p>
  </div>

  <div class="section">
    <h2>7. Conclusion</h2>
    <p class="block">${conclusion || "—"}</p>
  </div>
</body>
</html>`;
}

export async function renderLabReportPdf(html) {
  const puppeteer = await import("puppeteer");
  const browser = await puppeteer.default.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    const buf = await page.pdf({
      format: "A4",
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: "<div></div>",
      footerTemplate: `<div style="width:100%;font-size:9px;text-align:center;color:#64748b;padding:0 12mm;font-family:Times,serif;">
        <span class="pageNumber"></span> / <span class="totalPages"></span>
      </div>`,
      margin: { top: "14mm", bottom: "18mm", left: "14mm", right: "14mm" },
    });
    return Buffer.from(buf);
  } finally {
    await browser.close();
  }
}

export function safePdfFileName(experiment) {
  const base = String(experiment || "lab-report")
    .replace(/[^a-zA-Z0-9-_]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  return `${base || "lab-report"}.pdf`;
}
