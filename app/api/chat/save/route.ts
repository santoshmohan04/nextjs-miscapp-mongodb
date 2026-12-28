import ChatHistory from "@/models/ChatHistory";
import { connectDB } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";

export async function POST(req: Request) {
  try {
    await connectDB();

    const user = await getSessionUser();
    if (!user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED");
    }

    const body = await req.json();
    const sender = typeof body?.sender === "string" ? body.sender.trim() : "";
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!sender || !text) {
      return errorResponse("sender and text are required", 400, "VALIDATION_ERROR");
    }

    await ChatHistory.findOneAndUpdate(
      { userId: user._id },
      { $push: { messages: { sender, text, createdAt: new Date() } } },
      { upsert: true }
    );

    return successResponse({ message: "Saved" });
  } catch {
    return errorResponse("Failed to save chat message", 500, "CHAT_SAVE_FAILED");
  }
}
