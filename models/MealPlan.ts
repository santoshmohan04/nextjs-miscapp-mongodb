import mongoose, { Schema, Document, Model } from "mongoose";

export const MEAL_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export type MealDay = (typeof MEAL_DAYS)[number];

export interface IMealPlan {
  userId: mongoose.Types.ObjectId;
  days: Partial<Record<MealDay, mongoose.Types.ObjectId | null>>;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IMealPlanDocument extends IMealPlan, Document {
  _id: mongoose.Types.ObjectId;
}

const MealPlanSchema = new Schema<IMealPlanDocument>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AuthUser",
      required: true,
      unique: true,
      index: true,
    },
    days: {
      Mon: { type: mongoose.Schema.Types.ObjectId, ref: "Recipe", default: null },
      Tue: { type: mongoose.Schema.Types.ObjectId, ref: "Recipe", default: null },
      Wed: { type: mongoose.Schema.Types.ObjectId, ref: "Recipe", default: null },
      Thu: { type: mongoose.Schema.Types.ObjectId, ref: "Recipe", default: null },
      Fri: { type: mongoose.Schema.Types.ObjectId, ref: "Recipe", default: null },
      Sat: { type: mongoose.Schema.Types.ObjectId, ref: "Recipe", default: null },
      Sun: { type: mongoose.Schema.Types.ObjectId, ref: "Recipe", default: null },
    },
  },
  { timestamps: true }
);

const MealPlan: Model<IMealPlanDocument> =
  (mongoose.models.MealPlan as Model<IMealPlanDocument> | undefined) ??
  mongoose.model<IMealPlanDocument>("MealPlan", MealPlanSchema);

export default MealPlan;
