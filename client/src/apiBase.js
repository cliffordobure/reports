/**
 * Production: set VITE_API_BASE_URL in Vercel (e.g. https://your-api.onrender.com) — no trailing slash.
 * Local dev: leave unset; Vite proxies /api → localhost:5000.
 */
const raw = import.meta.env.VITE_API_BASE_URL || "";
export const API_BASE = String(raw).replace(/\/$/, "");

export function apiUrl(path) {
  const p = path.startsWith("/") ? path : `/${path}`;
  if (!API_BASE) return p;
  return `${API_BASE}${p}`;
}
