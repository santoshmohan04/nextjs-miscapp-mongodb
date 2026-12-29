/**
 * @swagger
 * tags:
 *   - name: Bookmarks
 *     description: Manage bookmarks

 * components:
 *   schemas:
 *     ApiError:
 *       type: object
 *       required:
 *         - success
 *         - error
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         error:
 *           type: object
 *           required:
 *             - message
 *           properties:
 *             message:
 *               type: string
 *             code:
 *               type: string
 *     Bookmark:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         title:
 *           type: string
 *         link:
 *           type: string
 *         description:
 *           type: string
 *         category:
 *           type: string
 *         favorite:
 *           type: boolean
 *         thumbnail:
 *           type: string
 *         createdAt:
 *           type: string
 *         updatedAt:
 *           type: string
 *
 * /api/bookmarks:
 *   get:
 *     summary: Get a page of bookmarks
 *     description: Returns the authenticated user's filtered, sorted bookmark page.
 *     tags:
 *       - Bookmarks
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *           maxLength: 120
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [recent, title, favorites]
 *     responses:
 *       200:
 *         description: List of bookmarks
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Bookmark'
 *                 meta:
 *                   type: object
 *                   properties:
 *                     count:
 *                       type: integer
 *                     total:
 *                       type: integer
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *
 *   post:
 *     summary: Create a new bookmark
 *     description: Creates a bookmark and automatically generates a thumbnail.
 *     tags:
 *       - Bookmarks
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 example: Google
 *               link:
 *                 type: string
 *                 example: https://google.com
 *               description:
 *                 type: string
 *                 example: Search Engine
 *               category:
 *                 type: string
 *                 example: General
 *               favorite:
 *                 type: boolean
 *                 example: false
 *     responses:
 *       201:
 *         description: Bookmark created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Bookmark'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 */

import Bookmark from "@/models/Bookmark";
import { connectDB } from "@/lib/mongodb";
import { getThumbnail } from "@/utils/get-thumbnail";
import { getSessionUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { logActivity } from "@/lib/activity-log";

// 📌 GET: Fetch All Bookmarks
export async function GET(req: Request) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED");
    }

    await connectDB();
    const searchParams = new URL(req.url).searchParams;
    const requestedPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
    const requestedLimit = Number.parseInt(searchParams.get("limit") ?? "10", 10);
    const page = Number.isFinite(requestedPage) ? Math.max(1, requestedPage) : 1;
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(100, Math.max(1, requestedLimit))
      : 10;
    const search = searchParams.get("search")?.trim().slice(0, 120) ?? "";
    const sort = searchParams.get("sort") ?? "recent";
    const tag = searchParams.get("tag")?.trim() ?? "";
    const read = searchParams.get("read");

    const query: Record<string, unknown> = { createdBy: sessionUser._id };
    if (tag) {
      query.tags = { $in: [tag] };
    }
    if (read === "true") {
      query.isRead = true;
    } else if (read === "false") {
      query.isRead = { $ne: true };
    }
    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const searchPattern = new RegExp(escapedSearch, "i");
      query.$or = [
        { title: searchPattern },
        { link: searchPattern },
        { description: searchPattern },
        { category: searchPattern },
        { tags: searchPattern },
      ];
    }

    const sortOrder: Record<string, 1 | -1> = sort === "title"
      ? { title: 1 as const, _id: 1 as const }
      : sort === "favorites"
        ? { favorite: -1 as const, updatedAt: -1 as const }
        : { updatedAt: -1 as const };

    const [bookmarks, total] = await Promise.all([
      Bookmark.find(query)
        .sort(sortOrder)
        .skip((page - 1) * limit)
        .limit(limit),
      Bookmark.countDocuments(query),
    ]);

    return successResponse(bookmarks, {
      count: bookmarks.length,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch {
    return errorResponse("Failed to fetch bookmarks", 500, "BOOKMARKS_FETCH_FAILED");
  }
}

// 📌 POST: Create Bookmark
export async function POST(req: Request) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED");
    }

    await connectDB();
    const body = await req.json();

    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const link = typeof body?.link === "string" ? body.link.trim() : "";
    if (!title || !link) {
      return errorResponse("Title and link are required", 400, "VALIDATION_ERROR");
    }

    const thumbnail = await getThumbnail(link);

    const createdBookmark = await Bookmark.create({
      ...body,
      createdBy: sessionUser._id,
      thumbnail,
    });

    const bookmark = Array.isArray(createdBookmark)
      ? createdBookmark[0]
      : createdBookmark;

    if (bookmark) {
      await logActivity(sessionUser._id, "BOOKMARK_CREATED", "bookmark", bookmark._id, {
        title: bookmark.title,
        link: bookmark.link,
      });
    }

    return successResponse(bookmark, { statusCode: 201 });
  } catch {
    return errorResponse("Failed to create bookmark", 500, "BOOKMARK_CREATE_FAILED");
  }
}
