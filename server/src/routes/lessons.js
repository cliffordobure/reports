import crypto from "crypto";
import { Router } from "express";
import { body, param, validationResult } from "express-validator";
import { requireAuth } from "../middleware/auth.js";
import { Lesson } from "../models/Lesson.js";
import { Payment } from "../models/Payment.js";
import { QuizResult } from "../models/QuizResult.js";
import { User } from "../models/User.js";
import { generateLessonContent } from "../services/lessonScriptService.js";
import { enrichLessonMedia } from "../services/lessonMediaService.js";
import { getVideoStatus } from "../services/heygenService.js";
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

router.get("/", async (req, res, next) => {
  try {
    const list = await Lesson.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .limit(40)
      .lean();
    res.json(list);
  } catch (e) {
    next(e);
  }
});

router.post(
  "/",
  [
    body("topic").trim().isLength({ min: 3, max: 300 }),
    body("educationLevel").isIn(["primary", "highschool"]),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const { topic, educationLevel } = req.body;
      const lesson = await Lesson.create({
        userId: req.userId,
        topic,
        educationLevel,
        paymentStatus: mustPay() ? "unpaid" : "success",
        generationStatus: "idle",
      });
      res.status(201).json(lesson);
    } catch (e) {
      next(e);
    }
  }
);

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
      const lesson = await Lesson.findOne({
        _id: req.params.id,
        userId: req.userId,
      });
      if (!lesson) {
        return res.status(404).json({ message: "Lesson not found" });
      }
      const reference =
        req.body.reference || `MOCK-LSN-${lesson._id.toString().slice(-8)}`;
      const payment = await Payment.create({
        userId: req.userId,
        lessonId: lesson._id,
        amount: reportPriceKes(),
        status: "success",
        reference,
      });
      lesson.paymentStatus = "success";
      lesson.paymentId = payment._id;
      await lesson.save();
      res.json({ lesson, payment });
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
      const lesson = await Lesson.findOne({
        _id: req.params.id,
        userId: req.userId,
      });
      if (!lesson) {
        return res.status(404).json({ message: "Lesson not found" });
      }
      if (lesson.paymentStatus === "success") {
        return res.status(400).json({ message: "Lesson is already paid" });
      }

      const clientUrl = (process.env.CLIENT_URL || "").replace(/\/$/, "");
      if (!clientUrl) {
        return res.status(500).json({
          message:
            "Set CLIENT_URL to your frontend base URL for Paystack callbacks",
        });
      }

      const user = await User.findById(req.userId).select("email");
      if (!user?.email) {
        return res.status(400).json({ message: "User email missing" });
      }

      const reference = `AVLM_${lesson._id}_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
      const payment = await Payment.create({
        userId: req.userId,
        lessonId: lesson._id,
        amount: reportPriceKes(),
        status: "pending",
        reference,
      });

      lesson.paymentStatus = "pending";
      lesson.paymentId = payment._id;
      await lesson.save();

      const callbackUrl = `${clientUrl}/learn/payment/paystack/return`;
      try {
        const init = await initializeTransaction({
          email: user.email,
          reference,
          callbackUrl,
          metadata: {
            lesson_id: lesson._id.toString(),
            user_id: req.userId.toString(),
            product: "lesson",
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
        lesson.paymentStatus = "unpaid";
        lesson.paymentId = null;
        await lesson.save();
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
    const lesson = await Lesson.findOne({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!lesson) {
      return res.status(404).json({ message: "Lesson not found" });
    }
    if (mustPay() && lesson.paymentStatus !== "success") {
      return res.status(402).json({
        message: "Payment required before generating lesson",
        paymentStatus: lesson.paymentStatus,
      });
    }

    lesson.generationStatus = "pending";
    lesson.generationError = undefined;
    await lesson.save();

    try {
      const content = await generateLessonContent({
        topic: lesson.topic,
        educationLevel: lesson.educationLevel,
      });
      lesson.script = content.script;
      lesson.slides = content.slides;
      lesson.questions = content.questions;

      const media = await enrichLessonMedia({
        topic: lesson.topic,
        educationLevel: lesson.educationLevel,
        diagrams: content.diagrams,
        slides: content.slides,
        script: content.script,
      });
      lesson.diagrams = media.diagrams;
      lesson.videoUrl = media.videoUrl || null;
      lesson.videoThumbnailUrl = media.videoThumbnailUrl || null;
      lesson.videoJobId = media.videoJobId || null;
      lesson.videoStatus = media.videoStatus || "none";
      lesson.videoError = media.videoError || null;

      lesson.generationStatus = "complete";
      await lesson.save();
      res.json(lesson);
    } catch (genErr) {
      lesson.generationStatus = "failed";
      lesson.generationError = genErr.message || "Generation failed";
      await lesson.save();
      next(genErr);
    }
  } catch (e) {
    next(e);
  }
});

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

router.post(
  "/:id/quiz/submit",
  param("id").isMongoId(),
  body("answers").isObject(),
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const lesson = await Lesson.findOne({
        _id: req.params.id,
        userId: req.userId,
      }).lean();
      if (!lesson) {
        return res.status(404).json({ message: "Lesson not found" });
      }
      if (lesson.generationStatus !== "complete") {
        return res.status(400).json({ message: "Complete the lesson first" });
      }
      const questions = lesson.questions || [];
      const answers = req.body.answers || {};
      let score = 0;
      const breakdown = [];

      for (const q of questions) {
        const given = answers[q.id];
        const givenStr =
          given == null ? "" : Array.isArray(given) ? given.join(",") : String(given);
        let ok = false;
        if (q.type === "mcq") {
          ok = norm(givenStr) === norm(q.correctAnswer);
        } else {
          const g = norm(givenStr);
          const c = norm(q.correctAnswer);
          ok = g.length > 0 && (g === c || g.includes(c) || c.includes(g));
        }
        if (ok) score += 1;
        breakdown.push({
          id: q.id,
          correct: ok,
          yourAnswer: givenStr,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
        });
      }

      const maxScore = questions.length;
      await QuizResult.create({
        userId: req.userId,
        lessonId: lesson._id,
        score,
        maxScore,
        answers,
        breakdown,
      });

      res.json({ score, maxScore, breakdown });
    } catch (e) {
      next(e);
    }
  }
);

router.get(
  "/:id/video/status",
  param("id").isMongoId(),
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const lesson = await Lesson.findOne({
        _id: req.params.id,
        userId: req.userId,
      });
      if (!lesson) {
        return res.status(404).json({ message: "Lesson not found" });
      }
      if (!lesson.videoJobId) {
        return res.json({
          videoStatus: lesson.videoStatus,
          videoUrl: lesson.videoUrl,
          videoThumbnailUrl: lesson.videoThumbnailUrl,
          videoError: lesson.videoError,
        });
      }
      const st = await getVideoStatus(lesson.videoJobId);
      if (st.status === "completed" && st.videoUrl) {
        lesson.videoUrl = st.videoUrl;
        lesson.videoThumbnailUrl = st.thumbnailUrl || lesson.videoThumbnailUrl;
        lesson.videoStatus = "completed";
        lesson.videoError = null;
        await lesson.save();
      } else if (st.status === "failed") {
        lesson.videoStatus = "failed";
        lesson.videoError = st.error || "Video failed";
        await lesson.save();
      }
      res.json({
        videoStatus: lesson.videoStatus,
        videoUrl: lesson.videoUrl,
        videoThumbnailUrl: lesson.videoThumbnailUrl,
        videoError: lesson.videoError,
        heygenStatus: st.status,
      });
    } catch (e) {
      next(e);
    }
  }
);

router.get("/:id", param("id").isMongoId(), async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const lesson = await Lesson.findOne({
      _id: req.params.id,
      userId: req.userId,
    }).lean();
    if (!lesson) {
      return res.status(404).json({ message: "Lesson not found" });
    }
    res.json(lesson);
  } catch (e) {
    next(e);
  }
});

export default router;
