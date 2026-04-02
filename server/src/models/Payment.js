import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    reportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Report",
    },
    lessonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
    },
    amount: { type: Number, required: true, default: 75 },
    status: {
      type: String,
      enum: ["pending", "success", "failed"],
      default: "pending",
    },
    reference: { type: String, trim: true, unique: true, sparse: true },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: false } }
);

paymentSchema.pre("validate", function validateProductRef(next) {
  const r = this.reportId != null;
  const l = this.lessonId != null;
  if (r === l) {
    next(new Error("Payment must reference exactly one of reportId or lessonId"));
  } else {
    next();
  }
});

export const Payment = mongoose.model("Payment", paymentSchema);
