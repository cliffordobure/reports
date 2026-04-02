import mongoose from "mongoose";

const lessonSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    topic: { type: String, required: true, trim: true },
    educationLevel: {
      type: String,
      enum: ["primary", "highschool"],
      required: true,
    },
    script: { type: mongoose.Schema.Types.Mixed },
    slides: [{ type: mongoose.Schema.Types.Mixed }],
    diagrams: [{ type: mongoose.Schema.Types.Mixed }],
    questions: [{ type: mongoose.Schema.Types.Mixed }],
    videoUrl: { type: String, trim: true },
    videoThumbnailUrl: { type: String, trim: true },
    videoJobId: { type: String, trim: true },
    videoStatus: {
      type: String,
      enum: ["none", "processing", "completed", "failed"],
      default: "none",
    },
    videoError: { type: String, trim: true },
    generationStatus: {
      type: String,
      enum: ["idle", "pending", "complete", "failed"],
      default: "idle",
    },
    generationError: { type: String },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "pending", "success"],
      default: "unpaid",
    },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: "Payment" },
  },
  { timestamps: { createdAt: "createdAt", updatedAt: true } }
);

export const Lesson = mongoose.model("Lesson", lessonSchema);
