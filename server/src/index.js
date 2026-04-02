import "dotenv/config";
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { connectDb } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import reportRoutes from "./routes/reports.js";
import lessonRoutes from "./routes/lessons.js";
import paymentRoutes from "./routes/payments.js";
import paystackWebhook from "./routes/paystackWebhook.js";
import {
  isPaystackConfigured,
  reportPriceKes,
  paystackSecretKeyIssues,
} from "./services/paystackService.js";
import { isConceptVizConfigured } from "./services/conceptVizService.js";
import { isHeyGenConfigured } from "./services/heygenService.js";

const app = express();
const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error("Set JWT_SECRET in .env (at least 16 characters).");
  process.exit(1);
}

await connectDb();

const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      if (allowedOrigins.length === 0) return cb(null, true);
      if (allowedOrigins.includes(origin)) return cb(null, true);
      cb(null, false);
    },
    credentials: true,
  })
);

app.post(
  "/api/webhooks/paystack",
  express.raw({ type: "application/json" }),
  paystackWebhook
);

app.use(express.json({ limit: "2mb" }));

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/payments/config", (_req, res) => {
  res.json({
    paystackEnabled: isPaystackConfigured(),
    reportPriceKes: reportPriceKes(),
    currency: (process.env.PAYSTACK_CURRENCY || "KES").trim(),
    paystackSecretKeyHint: paystackSecretKeyIssues(),
    conceptVizEnabled: isConceptVizConfigured(),
    heygenEnabled: isHeyGenConfigured(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/lessons", lessonRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || "Server error",
  });
});

app.listen(PORT, () => {
  console.log(`SARG API listening on http://localhost:${PORT}`);
  if (isHeyGenConfigured()) {
    console.log(
      "[HeyGen] Instructor video enabled (lessons will call video API on generate)."
    );
  } else {
    console.log(
      "[HeyGen] Not enabled — set HEYGEN_API_KEY and real HEYGEN_AVATAR_ID + HEYGEN_VOICE_ID from GET https://api.heygen.com/v2/avatars and /v2/voices"
    );
  }
  if (isConceptVizConfigured()) {
    console.log("[ConceptViz] Diagram images enabled.");
  }
});
