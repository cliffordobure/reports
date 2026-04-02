import { Router } from "express";
import { body, validationResult } from "express-validator";
import { requireAuth } from "../middleware/auth.js";
import { Payment } from "../models/Payment.js";
import { finalizePaystackReference } from "../services/paystackService.js";

const router = Router();
router.use(requireAuth);

router.post(
  "/paystack/verify",
  body("reference").trim().notEmpty(),
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const { reference } = req.body;
      const payment = await Payment.findOne({
        reference,
        userId: req.userId,
      });
      if (!payment) {
        return res.status(404).json({ message: "Payment not found" });
      }
      const result = await finalizePaystackReference(reference);
      if (!result.ok) {
        return res.status(400).json({
          message: "Payment could not be verified",
          reason: result.reason,
        });
      }
      res.json({
        ok: true,
        reportId: payment.reportId ? payment.reportId.toString() : null,
        lessonId: payment.lessonId ? payment.lessonId.toString() : null,
      });
    } catch (e) {
      next(e);
    }
  }
);

export default router;
