import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPinnedPrompt {
  userId: mongoose.Types.ObjectId;
  label: string;
  prompt: string;
  createdAt?: Date;
}

export interface IPinnedPromptDocument extends IPinnedPrompt, Document {
  _id: mongoose.Types.ObjectId;
}

const PinnedPromptSchema = new Schema<IPinnedPromptDocument>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AuthUser",
      required: true,
      index: true,
    },
    label: { type: String, required: true, trim: true },
    prompt: { type: String, required: true, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const PinnedPrompt: Model<IPinnedPromptDocument> =
  (mongoose.models.PinnedPrompt as Model<IPinnedPromptDocument> | undefined) ??
  mongoose.model<IPinnedPromptDocument>("PinnedPrompt", PinnedPromptSchema);

export default PinnedPrompt;
