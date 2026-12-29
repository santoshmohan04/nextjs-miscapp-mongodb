import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import PinnedPrompt from "@/models/PinnedPrompt";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return errorResponse("Unauthorized", 401, "UNAUTHORIZED");

    await connectDB();
    const prompts = await PinnedPrompt.find({ userId: user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    return successResponse(prompts);
  } catch {
    return errorResponse("Failed to fetch pinned prompts", 500, "PROMPTS_FETCH_FAILED");
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return errorResponse("Unauthorized", 401, "UNAUTHORIZED");

    const body = await req.json();
    const label = String(body?.label ?? "").trim();
    const prompt = String(body?.prompt ?? "").trim();
    if (!label || !prompt) {
      return errorResponse("label and prompt are required", 400, "VALIDATION_ERROR");
    }

    await connectDB();
    const created = await PinnedPrompt.create({ userId: user._id, label, prompt });
    return successResponse(created, { statusCode: 201 });
  } catch {
    return errorResponse("Failed to save pinned prompt", 500, "PROMPT_CREATE_FAILED");
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return errorResponse("Unauthorized", 401, "UNAUTHORIZED");

    const id = new URL(req.url).searchParams.get("id") ?? "";
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse("Invalid prompt ID", 400, "INVALID_PROMPT_ID");
    }

    await connectDB();
    const deleted = await PinnedPrompt.findOneAndDelete({ _id: id, userId: user._id });
    if (!deleted) return errorResponse("Prompt not found", 404, "PROMPT_NOT_FOUND");
    return successResponse({ message: "Deleted" });
  } catch {
    return errorResponse("Failed to delete pinned prompt", 500, "PROMPT_DELETE_FAILED");
  }
}
