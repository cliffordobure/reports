import crypto from "crypto";
import { Payment } from "../models/Payment.js";
import { Report } from "../models/Report.js";
import { Lesson } from "../models/Lesson.js";

const PAYSTACK_BASE = "https://api.paystack.co";

/** Strip whitespace, quotes, and invisible chars often introduced by .env editors. */
export function normalizePaystackSecret(raw) {
  if (raw == null) return "";
  let s = String(raw).trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    s = s.slice(1, -1).trim();
  }
  s = s.replace(/[\u200B-\u200D\uFEFF]/g, "");
  return s;
}

function getSecretKey() {
  return normalizePaystackSecret(process.env.PAYSTACK_SECRET_KEY);
}

export function paystackSecretKeyIssues() {
  const s = getSecretKey();
  if (!s) return null;
  if (s.startsWith("pk_test_") || s.startsWith("pk_live_")) {
    return "PAYSTACK_SECRET_KEY is set to a public key (pk_…). Use the secret key from Paystack Dashboard → Settings → API Keys & Webhooks (starts with sk_test_ or sk_live_).";
  }
  if (!s.startsWith("sk_test_") && !s.startsWith("sk_live_")) {
    return "PAYSTACK_SECRET_KEY must start with sk_test_ (test) or sk_live_ (live).";
  }
  return null;
}

export function isPaystackConfigured() {
  return Boolean(getSecretKey());
}

export function reportPriceKes() {
  const n = Number(process.env.REPORT_PRICE_KES);
  return Number.isFinite(n) && n > 0 ? n : 75;
}

/** KES smallest unit (cents): 75 KES → 7500 */
export function amountInKesSubunit() {
  return Math.round(reportPriceKes() * 100);
}

async function paystackFetch(path, options = {}) {
  const formatHint = paystackSecretKeyIssues();
  if (formatHint) {
    const err = new Error(formatHint);
    err.status = 500;
    throw err;
  }
  const secret = getSecretKey();
  if (!secret) {
    const err = new Error("Paystack is not configured");
    err.status = 503;
    throw err;
  }
  const res = await fetch(`${PAYSTACK_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.status) {
    let message = data.message || "Paystack request failed";
    if (/invalid key/i.test(String(message))) {
      message +=
        " — Use the Secret Key (sk_test_… or sk_live_…) from Paystack Dashboard → Settings → API Keys & Webhooks, not the Public Key. Re-copy the full key or generate a new secret key if this one was rotated.";
    }
    const err = new Error(message);
    err.status = 502;
    err.paystack = data;
    throw err;
  }
  return data;
}

export async function initializeTransaction({
  email,
  reference,
  callbackUrl,
  metadata = {},
}) {
  const amount = amountInKesSubunit();
  const currency = (process.env.PAYSTACK_CURRENCY || "KES").trim();
  const body = {
    email,
    amount: String(amount),
    currency,
    reference,
    callback_url: callbackUrl,
    metadata,
  };
  return paystackFetch("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function verifyTransaction(reference) {
  const encoded = encodeURIComponent(reference);
  return paystackFetch(`/transaction/verify/${encoded}`, { method: "GET" });
}

export function verifyWebhookSignature(rawBodyBuffer, signatureHeader) {
  const secret = getSecretKey();
  if (!secret || !signatureHeader) return false;
  const hash = crypto.createHmac("sha512", secret).update(rawBodyBuffer).digest("hex");
  return hash === signatureHeader;
}

/**
 * Confirms payment with Paystack and updates Payment + Report (idempotent).
 */
export async function finalizePaystackReference(reference) {
  if (!reference || typeof reference !== "string") return { ok: false, reason: "bad_ref" };

  const payment = await Payment.findOne({ reference });
  if (!payment) return { ok: false, reason: "not_found" };
  if (payment.status === "success") return { ok: true, already: true };

  const verified = await verifyTransaction(reference);
  const tx = verified.data;
  if (!tx || tx.status !== "success") {
    payment.status = "failed";
    await payment.save();
    return { ok: false, reason: "not_paid" };
  }

  const expected = amountInKesSubunit();
  const paid = Number(tx.amount);
  if (paid !== expected) {
    payment.status = "failed";
    await payment.save();
    return { ok: false, reason: "amount_mismatch" };
  }

  payment.status = "success";
  await payment.save();

  if (payment.reportId) {
    const report = await Report.findById(payment.reportId);
    if (report) {
      report.paymentStatus = "success";
      report.paymentId = payment._id;
      await report.save();
    }
  }
  if (payment.lessonId) {
    const lesson = await Lesson.findById(payment.lessonId);
    if (lesson) {
      lesson.paymentStatus = "success";
      lesson.paymentId = payment._id;
      await lesson.save();
    }
  }

  return { ok: true };
}
