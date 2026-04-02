import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api.js";

export default function PaystackReturn() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("Verifying payment…");
  const [error, setError] = useState("");

  useEffect(() => {
    const reference = params.get("reference") || params.get("trxref");
    if (!reference) {
      setError("Missing payment reference. Return to your purchase and try again.");
      setStatus("");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const data = await api.paystackVerify(reference);
        if (cancelled) return;
        if (data.lessonId) {
          navigate(`/learn/${data.lessonId}/play`, { replace: true });
        } else if (data.reportId) {
          navigate(`/reports/${data.reportId}/preview`, { replace: true });
        } else {
          setStatus("");
          setError("Payment verified but no product was linked. Contact support.");
        }
      } catch (e) {
        if (!cancelled) {
          setStatus("");
          setError(e.message || "We could not confirm this payment.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [params, navigate]);

  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center">
      {status && <p className="text-slate-600">{status}</p>}
      {error && (
        <div className="mt-2">
          <p className="text-red-600">{error}</p>
          <Link
            to="/dashboard"
            className="inline-block mt-6 text-accent font-medium hover:underline"
          >
            Back to dashboard
          </Link>
        </div>
      )}
    </div>
  );
}
