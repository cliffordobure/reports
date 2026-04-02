import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["lab", "project", "attachment"],
      required: true,
    },
    format: { type: String, required: true },
    subject: { type: String },
    inputData: { type: mongoose.Schema.Types.Mixed, required: true },
    generatedContent: { type: mongoose.Schema.Types.Mixed },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "pending", "success"],
      default: "unpaid",
    },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: "Payment" },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: false } }
);

export const Report = mongoose.model("Report", reportSchema);
