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
    const items = Array.isArray(body?.bookmarks) ? body.bookmarks : Array.isArray(body) ? body : null;
    if (!items || items.length === 0) {
      return errorResponse("Provide a non-empty array of bookmarks to import", 400, "VALIDATION_ERROR");
    }

    const docs = [];
    for (const raw of items.slice(0, 100)) {
      const title = typeof raw?.title === "string" ? raw.title.trim() : "";
      const link = typeof raw?.link === "string" ? raw.link.trim() : "";
      if (!title || !link) continue;
      try {
        const parsed = new URL(link);
        if (!["http:", "https:"].includes(parsed.protocol)) continue;
      } catch {
        continue;
      }
      docs.push({
        createdBy: sessionUser._id,
        title,
        link,
        description: typeof raw?.description === "string" ? raw.description.trim() : undefined,
        category: typeof raw?.category === "string" ? raw.category.trim() : undefined,
        tags: Array.isArray(raw?.tags) ? raw.tags.map((t: unknown) => String(t).trim()).filter(Boolean) : [],
        favorite: Boolean(raw?.favorite),
        isRead: Boolean(raw?.isRead),
      });
    }

    if (docs.length === 0) {
      return errorResponse("No valid bookmarks found in import payload", 400, "VALIDATION_ERROR");
    }

    await connectDB();
    const inserted = await Bookmark.insertMany(docs);
    return successResponse({ importedCount: inserted.length }, { statusCode: 201 });
  } catch {
    return errorResponse("Failed to import bookmarks", 500, "BOOKMARK_IMPORT_FAILED");
  }
}
