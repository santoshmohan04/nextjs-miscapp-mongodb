import mongoose, { Schema, Document, Model } from "mongoose";

export interface IBookmark {
  createdBy: mongoose.Types.ObjectId;
  title: string;
  link: string;
  description?: string;
  category?: string;
  tags?: string[];
  thumbnail?: string;
  favorite?: boolean;
  isRead?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IBookmarkDocument extends IBookmark, Document {
  _id: mongoose.Types.ObjectId;
}

const BookmarkSchema = new Schema<IBookmarkDocument>(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AuthUser",
      required: true,
    },
    title: { type: String, required: true },
    link: { type: String, required: true },
    description: { type: String },
    category: { type: String },
    tags: { type: [String], default: [], index: true },
    thumbnail: { type: String },
    favorite: { type: Boolean, default: false },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

BookmarkSchema.index({ createdBy: 1, updatedAt: -1 });
BookmarkSchema.index({ createdBy: 1, favorite: -1, updatedAt: -1 });

// ✅ Turbopack-safe model creation (NO UNION TYPE)
const Bookmark: Model<IBookmarkDocument> =
  (mongoose.models.Bookmark as Model<IBookmarkDocument> | undefined) ??
  mongoose.model<IBookmarkDocument>("Bookmark", BookmarkSchema);

export default Bookmark;
