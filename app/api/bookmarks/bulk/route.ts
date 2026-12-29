import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import Bookmark from "@/models/Bookmark";

export async function POST(req: Request) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED");
    }

    const body = await req.json();
    const action = String(body?.action ?? "");
    const rawIds = Array.isArray(body?.ids) ? body.ids : [];
    const ids = rawIds
      .map((id: unknown) => String(id))
      .filter((id: string) => mongoose.Types.ObjectId.isValid(id));

    if (ids.length === 0) {
      return errorResponse("At least one valid bookmark ID is required", 400, "VALIDATION_ERROR");
    }

    await connectDB();
    const filter = { _id: { $in: ids }, createdBy: sessionUser._id };

    if (action === "delete") {
      const result = await Bookmark.deleteMany(filter);
      return successResponse({ deletedCount: result.deletedCount ?? 0 });
    }
    if (action === "favorite" || action === "unfavorite") {
      const result = await Bookmark.updateMany(filter, { $set: { favorite: action === "favorite" } });
      return successResponse({ modifiedCount: result.modifiedCount ?? 0 });
    }
    if (action === "markRead" || action === "markUnread") {
      const result = await Bookmark.updateMany(filter, { $set: { isRead: action === "markRead" } });
      return successResponse({ modifiedCount: result.modifiedCount ?? 0 });
    }
    if (action === "setCategory") {
      const category = typeof body?.category === "string" ? body.category.trim() : "";
      const result = await Bookmark.updateMany(filter, { $set: { category } });
      return successResponse({ modifiedCount: result.modifiedCount ?? 0 });
    }

    return errorResponse("Unsupported bulk action", 400, "VALIDATION_ERROR");
  } catch {
    return errorResponse("Failed to execute bulk bookmark action", 500, "BOOKMARK_BULK_FAILED");
  }
}
