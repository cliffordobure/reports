import crypto from "crypto";
import { Router } from "express";
import { body, param, validationResult } from "express-validator";
import { requireAuth } from "../middleware/auth.js";
import { Report } from "../models/Report.js";
import { Payment } from "../models/Payment.js";
import { User } from "../models/User.js";
import { generateLabReportChemistry } from "../services/aiService.js";
import {
  buildLabReportHtml,
  renderLabReportPdf,
  safePdfFileName,
} from "../services/pdfService.js";
import {
  initializeTransaction,
  isPaystackConfigured,
  reportPriceKes,
} from "../services/paystackService.js";

const router = Router();
router.use(requireAuth);

function paymentRequired() {
  return process.env.PAYMENT_REQUIRED === "true";
}

function mustPay() {
  return paymentRequired() || isPaystackConfigured();
}

const labChemistryValidators = [
  body("experiment").trim().isLength({ min: 3, max: 500 }),
  body("results").trim().isLength({ min: 1, max: 20000 }),
  body("observations").trim().isLength({ min: 1, max: 20000 }),
  body("studentName").trim().isLength({ min: 2, max: 120 }),
];

router.get("/", async (req, res, next) => {
  try {
    const list = await Report.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json(list);
  } catch (e) {
    next(e);
  }
});

router.get("/:id/pdf", param("id").isMongoId(), async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const report = await Report.findOne({
      _id: req.params.id,
      userId: req.userId,
    }).lean();
    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }
    if (mustPay() && report.paymentStatus !== "success") {
      return res.status(402).json({ message: "Payment required" });
    }
    const sections = report.generatedContent?.sections;
    if (!sections || typeof sections !== "object") {
      return res.status(400).json({
        message: "Generate the report first before downloading PDF",
      });
    }
    const html = buildLabReportHtml(report);
    const pdfBuffer = await renderLabReportPdf(html);
    const filename = safePdfFileName(report.inputData?.experiment);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(pdfBuffer);
  } catch (e) {
    next(e);
  }
});

router.get("/:id", param("id").isMongoId(), async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const report = await Report.findOne({
      _id: req.params.id,
      userId: req.userId,
    }).lean();
    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }
    res.json(report);
  } catch (e) {
    next(e);
  }
});

router.post(
  "/",
  [
    body("type").equals("lab"),
    body("format").isIn(["standard", "school-specific"]),
    body("subject").equals("chemistry"),
    ...labChemistryValidators,
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const { type, format, subject, experiment, results, observations, studentName } =
        req.body;
      const inputData = { experiment, results, observations, studentName };
      const report = await Report.create({
        userId: req.userId,
        type,
        format,
        subject,
        inputData,
        paymentStatus: mustPay() ? "unpaid" : "success",
      });
      res.status(201).json(report);
    } catch (e) {
      next(e);
    }
  }
);

/**
 * Dev-only stub when Paystack is not configured.
 * Disabled in production if Paystack keys are set.
 */
router.post(
  "/:id/payment/mock",
  param("id").isMongoId(),
  body("reference").optional().trim().isLength({ max: 64 }),
  async (req, res, next) => {
    try {
      if (isPaystackConfigured() && process.env.NODE_ENV === "production") {
        return res.status(403).json({ message: "Use Paystack checkout" });
      }
      if (process.env.NODE_ENV === "production" && paymentRequired()) {
        return res.status(403).json({ message: "Mock payment disabled" });
      }
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const report = await Report.findOne({
        _id: req.params.id,
        userId: req.userId,
      });
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      const reference =
        req.body.reference || `MOCK-${report._id.toString().slice(-8)}`;
      const payment = await Payment.create({
        userId: req.userId,
        reportId: report._id,
        amount: 75,
        status: "success",
        reference,
      });
      report.paymentStatus = "success";
      report.paymentId = payment._id;
      await report.save();
      res.json({ report, payment });
    } catch (e) {
      next(e);
    }
  }
);

router.post(
  "/:id/payment/paystack/initialize",
  param("id").isMongoId(),
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      if (!isPaystackConfigured()) {
        return res.status(503).json({ message: "Paystack is not configured" });
      }
      const report = await Report.findOne({
        _id: req.params.id,
        userId: req.userId,
      });
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }
      if (report.paymentStatus === "success") {
        return res.status(400).json({ message: "Report is already paid" });
      }

      const clientUrl = (process.env.CLIENT_URL || "").replace(/\/$/, "");
      if (!clientUrl) {
        return res.status(500).json({
          message:
            "Set CLIENT_URL to your frontend base URL (e.g. https://app.example.com) for Paystack callbacks",
        });
      }

      const user = await User.findById(req.userId).select("email");
      if (!user?.email) {
        return res.status(400).json({ message: "User email missing" });
      }

      const reference = `SARG_${report._id}_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
      const amount = reportPriceKes();
      const payment = await Payment.create({
        userId: req.userId,
        reportId: report._id,
        amount,
        status: "pending",
        reference,
      });

      report.paymentStatus = "pending";
      report.paymentId = payment._id;
      await report.save();

      const callbackUrl = `${clientUrl}/reports/payment/paystack/return`;
      try {
        const init = await initializeTransaction({
          email: user.email,
          reference,
          callbackUrl,
          metadata: {
            report_id: report._id.toString(),
            user_id: req.userId.toString(),
          },
        });
        res.json({
          authorizationUrl: init.data.authorization_url,
          reference: init.data.reference,
          accessCode: init.data.access_code,
        });
      } catch (err) {
        payment.status = "failed";
        await payment.save();
        report.paymentStatus = "unpaid";
        report.paymentId = null;
        await report.save();
        throw err;
      }
    } catch (e) {
      next(e);
    }
  }
);

router.post("/:id/generate", param("id").isMongoId(), async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const report = await Report.findOne({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }
    if (mustPay() && report.paymentStatus !== "success") {
      return res.status(402).json({
        message: "Payment required before generation",
        paymentStatus: report.paymentStatus,
      });
    }
    if (report.type !== "lab" || report.subject !== "chemistry") {
      return res.status(400).json({ message: "Unsupported report type for MVP" });
    }
    const generated = await generateLabReportChemistry({
      inputData: report.inputData,
    });
    report.generatedContent = generated;
    await report.save();
    res.json(report);
  } catch (e) {
    next(e);
  }
});

export default router;
