/** Illustrative diagrams (match PDF styling loosely). */
import { useId } from "react";

export function ApparatusDiagram() {
  return (
    <figure className="my-6 rounded-lg border border-slate-200 bg-slate-50/80 p-4">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 320 220"
        className="w-full max-w-md mx-auto h-auto"
        aria-hidden
      >
        <text
          x="160"
          y="22"
          textAnchor="middle"
          fill="#64748b"
          style={{ fontFamily: "Georgia, serif", fontSize: 11 }}
        >
          Figure 1 — Typical titration setup (illustrative)
        </text>
        <line x1="160" y1="40" x2="160" y2="175" stroke="#334155" strokeWidth="2" />
        <rect x="148" y="175" width="24" height="8" fill="#94a3b8" stroke="#334155" />
        <path
          d="M 130 48 L 190 48 L 185 130 L 135 130 Z"
          fill="none"
          stroke="#0f766e"
          strokeWidth="2"
        />
        <line x1="160" y1="48" x2="160" y2="35" stroke="#0f766e" strokeWidth="2" />
        <rect x="152" y="28" width="16" height="8" rx="1" fill="#0d9488" stroke="#0f766e" />
        <ellipse cx="160" cy="185" rx="38" ry="12" fill="none" stroke="#334155" strokeWidth="2" />
        <path
          d="M 122 185 L 122 200 Q 160 215 198 200 L 198 185"
          fill="#e0f2fe"
          stroke="#334155"
          strokeWidth="2"
        />
        <line x1="230" y1="60" x2="280" y2="60" stroke="#cbd5e1" strokeWidth="4" />
        <rect x="250" y="55" width="40" height="70" fill="#f1f5f9" stroke="#64748b" strokeWidth="1" />
        <text
          x="270"
          y="140"
          textAnchor="middle"
          fill="#64748b"
          style={{ fontSize: 9 }}
        >
          Clamp &amp; stand
        </text>
      </svg>
    </figure>
  );
}

export function ProcedureDiagram() {
  const markerId = useId().replace(/:/g, "");
  return (
    <figure className="my-6 rounded-lg border border-slate-200 bg-slate-50/80 p-4">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 320 120"
        className="w-full max-w-md mx-auto h-auto"
        aria-hidden
      >
        <text
          x="160"
          y="18"
          textAnchor="middle"
          fill="#64748b"
          style={{ fontFamily: "Georgia, serif", fontSize: 11 }}
        >
          Figure 2 — Suggested workflow (illustrative)
        </text>
        <rect x="20" y="40" width="70" height="36" rx="4" fill="#ccfbf1" stroke="#0d9488" />
        <text x="55" y="62" textAnchor="middle" fill="#1e293b" style={{ fontSize: 9 }}>
          Prepare
        </text>
        <path
          d="M 95 58 L 115 58"
          stroke="#334155"
          strokeWidth="1"
          markerEnd={`url(#${markerId})`}
        />
        <rect x="120" y="40" width="70" height="36" rx="4" fill="#e0f2fe" stroke="#0284c7" />
        <text x="155" y="62" textAnchor="middle" fill="#1e293b" style={{ fontSize: 9 }}>
          Titrate
        </text>
        <path d="M 195 58 L 215 58" stroke="#334155" strokeWidth="1" />
        <rect x="220" y="40" width="80" height="36" rx="4" fill="#fef3c7" stroke="#d97706" />
        <text x="260" y="62" textAnchor="middle" fill="#1e293b" style={{ fontSize: 9 }}>
          Record
        </text>
        <defs>
          <marker
            id={markerId}
            markerWidth="6"
            markerHeight="6"
            refX="5"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L6,3 L0,6 Z" fill="#334155" />
          </marker>
        </defs>
      </svg>
    </figure>
  );
}
