import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { Recipe } from "@/models/Recipe";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED");
    }

    await connectDB();
    const [recipe] = await Recipe.aggregate([
      { $match: { createdBy: new mongoose.Types.ObjectId(String(user._id)) } },
      { $sample: { size: 1 } },
    ]);

    return successResponse(recipe ?? null);
  } catch {
    return errorResponse("Failed to fetch random recipe", 500, "RECIPE_RANDOM_FAILED");
  }
}
