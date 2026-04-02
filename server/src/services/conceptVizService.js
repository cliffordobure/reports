/**
 * ConceptViz — educational diagram API (https://conceptviz.app/docs/api)
 */

const CONCEPTVIZ_BASE = "https://conceptviz.app/api/v1";

export function isConceptVizConfigured() {
  return Boolean(normalizeKey(process.env.CONCEPTVIZ_API_KEY));
}

function normalizeKey(raw) {
  if (raw == null) return "";
  let s = String(raw).trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    s = s.slice(1, -1).trim();
  }
  return s.replace(/[\u200B-\u200D\uFEFF]/g, "");
}

export async function generateEducationalDiagram(prompt, options = {}) {
  const key = normalizeKey(process.env.CONCEPTVIZ_API_KEY);
  if (!key) return null;

  const quality =
    options.quality ||
    (process.env.CONCEPTVIZ_QUALITY && process.env.CONCEPTVIZ_QUALITY.trim()) ||
    "2k";

  const res = await fetch(`${CONCEPTVIZ_BASE}/generate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt: String(prompt).slice(0, 4000),
      quality,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      data.message ||
      data.error ||
      (typeof data.detail === "string" ? data.detail : null) ||
      `ConceptViz HTTP ${res.status}`;
    throw new Error(msg);
  }

  const url = data.images && data.images[0] && data.images[0].url;
  return url ? String(url) : null;
}
