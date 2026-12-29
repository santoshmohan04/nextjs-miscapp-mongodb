import mongoose, { Schema, Document, Model } from "mongoose";

export type ActivityType =
  | "RECIPE_CREATED"
  | "RECIPE_UPDATED"
  | "RECIPE_DELETED"
  | "BOOKMARK_CREATED"
  | "BOOKMARK_UPDATED"
  | "BOOKMARK_DELETED"
  | "NOTE_CREATED"
  | "NOTE_UPDATED"
  | "NOTE_DELETED"
  | "CHAT_MESSAGE_SENT"
  | "PROFILE_UPDATED"
  | "DATA_EXPORTED";

export interface IActivityLog {
  userId: mongoose.Types.ObjectId;
  type: ActivityType;
  entityType: string;
  entityId: mongoose.Types.ObjectId;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
}

export interface IActivityLogDocument extends IActivityLog, Document {
  _id: mongoose.Types.ObjectId;
}

const ActivityLogSchema = new Schema<IActivityLogDocument>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AuthUser",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "RECIPE_CREATED",
        "RECIPE_UPDATED",
        "RECIPE_DELETED",
        "BOOKMARK_CREATED",
        "BOOKMARK_UPDATED",
        "BOOKMARK_DELETED",
        "NOTE_CREATED",
        "NOTE_UPDATED",
        "NOTE_DELETED",
        "CHAT_MESSAGE_SENT",
        "PROFILE_UPDATED",
        "DATA_EXPORTED",
      ],
      required: true,
      index: true,
    },
    entityType: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

ActivityLogSchema.index({ userId: 1, createdAt: -1 });

const ActivityLog: Model<IActivityLogDocument> =
  (mongoose.models.ActivityLog as Model<IActivityLogDocument> | undefined) ??
  mongoose.model<IActivityLogDocument>("ActivityLog", ActivityLogSchema);

export default ActivityLog;
