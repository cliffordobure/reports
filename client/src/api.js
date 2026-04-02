import { apiUrl } from "./apiBase.js";

const TOKEN_KEY = "sarg_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const headers = { ...options.headers };
  if (options.body && typeof options.body === "object" && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(options.body);
  }
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(apiUrl(path), { ...options, headers });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text || res.statusText };
  }
  if (!res.ok) {
    const err = new Error(data?.message || "Request failed");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  register: (body) => request("/api/auth/register", { method: "POST", body }),
  login: (body) => request("/api/auth/login", { method: "POST", body }),
  paymentsConfig: () => request("/api/payments/config"),
  listReports: () => request("/api/reports"),
  getReport: (id) => request(`/api/reports/${id}`),
  createLabChemistry: (body) => request("/api/reports", { method: "POST", body }),
  paystackInitialize: (reportId) =>
    request(`/api/reports/${reportId}/payment/paystack/initialize`, {
      method: "POST",
    }),
  paystackVerify: (reference) =>
    request("/api/payments/paystack/verify", {
      method: "POST",
      body: { reference },
    }),
  mockPay: (id, reference) =>
    request(`/api/reports/${id}/payment/mock`, {
      method: "POST",
      body: reference ? { reference } : {},
    }),
  generateReport: (id) =>
    request(`/api/reports/${id}/generate`, { method: "POST" }),
  listLessons: () => request("/api/lessons"),
  createLesson: (body) => request("/api/lessons", { method: "POST", body }),
  getLesson: (id) => request(`/api/lessons/${id}`),
  lessonPaystackInitialize: (lessonId) =>
    request(`/api/lessons/${lessonId}/payment/paystack/initialize`, {
      method: "POST",
    }),
  lessonMockPay: (id) =>
    request(`/api/lessons/${id}/payment/mock`, { method: "POST" }),
  generateLesson: (id) =>
    request(`/api/lessons/${id}/generate`, { method: "POST" }),
  submitLessonQuiz: (id, answers) =>
    request(`/api/lessons/${id}/quiz/submit`, { method: "POST", body: { answers } }),
  lessonVideoStatus: (id) => request(`/api/lessons/${id}/video/status`),
  async downloadReportPdf(reportId, experimentTitle) {
    const headers = {};
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(apiUrl(`/api/reports/${reportId}/pdf`), { headers });
    if (!res.ok) {
      const text = await res.text();
      let data;
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { message: text || res.statusText };
      }
      const err = new Error(data.message || "PDF download failed");
      err.status = res.status;
      throw err;
    }
    const blob = await res.blob();
    const dispo = res.headers.get("Content-Disposition") || "";
    const m = /filename="([^"]+)"/i.exec(dispo);
    const fallback = String(experimentTitle || "lab-report")
      .replace(/[^a-zA-Z0-9-_]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80);
    const filename = m?.[1] || `${fallback || "lab-report"}.pdf`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },
};
