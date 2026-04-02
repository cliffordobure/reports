import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";

export default function LessonPaymentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState(null);
  const [config, setConfig] = useState(null);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [l, c] = await Promise.all([api.getLesson(id), api.paymentsConfig()]);
        if (!cancelled) {
          setLesson(l);
          setConfig(c);
          if (l.paymentStatus === "success") {
            navigate(`/learn/${id}/play`, { replace: true });
          }
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  async function startPaystack() {
    setPaying(true);
    setError("");
    try {
      const data = await api.lessonPaystackInitialize(id);
      if (data.authorizationUrl) {
        window.location.assign(data.authorizationUrl);
        return;
      }
      setError("No checkout URL returned from Paystack.");
    } catch (e) {
      setError(e.message || "Could not start checkout");
    } finally {
      setPaying(false);
    }
  }

  async function mockPay() {
    setPaying(true);
    setError("");
    try {
      await api.lessonMockPay(id);
      navigate(`/learn/${id}/play`);
    } catch (e) {
      setError(e.message || "Payment failed");
    } finally {
      setPaying(false);
    }
  }

  if (error && !lesson) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <p className="text-red-600">{error}</p>
        <Link to="/learn" className="text-violet-600 mt-4 inline-block font-medium">
          Back to learning
        </Link>
      </div>
    );
  }

  if (!lesson || !config) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center text-slate-500">Loading…</div>
    );
  }

  const price = config.reportPriceKes;
  const currency = config.currency || "KES";
  const paystackOn = config.paystackEnabled;

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <h1 className="font-display text-2xl font-bold text-ink">Lesson payment</h1>
      <p className="text-slate-600 mt-2 text-sm">
        {currency === "KES" ? (
          <>
            KSh <strong>{price}</strong> per lesson via Paystack.
          </>
        ) : (
          <>
            <strong>{price}</strong> {currency} per lesson via Paystack.
          </>
        )}{" "}
        After payment you can generate your AI lesson and play it in the browser.
      </p>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-slate-500">Topic</p>
        <p className="font-medium text-ink mt-1">{lesson.topic}</p>
        <p className="text-xs text-slate-500 mt-1 capitalize">{lesson.educationLevel}</p>
        <p className="mt-4 text-3xl font-display font-bold text-ink">
          {currency === "KES" ? `KSh ${price}` : `${price} ${currency}`}
        </p>

        {config.paystackSecretKeyHint && (
          <p className="mt-4 text-sm text-amber-900 bg-amber-50 rounded-lg px-3 py-2">
            {config.paystackSecretKeyHint}
          </p>
        )}
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

        {paystackOn ? (
          <button
            type="button"
            onClick={startPaystack}
            disabled={paying}
            className="mt-6 w-full rounded-xl bg-[#011B33] py-3 font-semibold text-white hover:opacity-95 disabled:opacity-60"
          >
            {paying ? "Opening Paystack…" : "Pay with Paystack"}
          </button>
        ) : (
          <>
            <p className="mt-4 text-sm text-amber-800 bg-amber-50 rounded-lg px-3 py-2">
              Paystack not configured — use simulate for local testing.
            </p>
            <button
              type="button"
              onClick={mockPay}
              disabled={paying}
              className="mt-4 w-full rounded-xl bg-slate-600 py-3 font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
            >
              {paying ? "Processing…" : "Simulate successful payment (dev)"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
