import mongoose from "mongoose";

const quizResultSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    lessonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      required: true,
      index: true,
    },
    score: { type: Number, required: true },
    maxScore: { type: Number, required: true },
    answers: { type: mongoose.Schema.Types.Mixed },
    breakdown: [{ type: mongoose.Schema.Types.Mixed }],
  },
  { timestamps: { createdAt: "createdAt", updatedAt: false } }
);

export const QuizResult = mongoose.model("QuizResult", quizResultSchema);
