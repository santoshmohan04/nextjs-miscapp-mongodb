import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import MealPlan, { MEAL_DAYS, type MealDay } from "@/models/MealPlan";
import { Recipe } from "@/models/Recipe";

type PopulatedRecipe = {
  _id: mongoose.Types.ObjectId;
  name: string;
  ingredients?: Array<{ name?: string; amount?: number }>;
};

function buildGroceryList(days: Record<string, PopulatedRecipe | null | undefined>) {
  const totals = new Map<string, { name: string; amount: number }>();
  for (const day of MEAL_DAYS) {
    const recipe = days[day];
    if (!recipe || !Array.isArray(recipe.ingredients)) continue;
    for (const ing of recipe.ingredients) {
      const name = String(ing?.name ?? "").trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const amt = Number(ing?.amount ?? 0);
      const prev = totals.get(key);
      if (prev) {
        prev.amount += Number.isFinite(amt) ? amt : 0;
      } else {
        totals.set(key, { name, amount: Number.isFinite(amt) ? amt : 0 });
      }
    }
  }
  return Array.from(totals.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return errorResponse("Unauthorized", 401, "UNAUTHORIZED");

    await connectDB();
    const plan = await MealPlan.findOne({ userId: user._id })
      .populate(MEAL_DAYS.map((day) => ({ path: `days.${day}`, select: "name ingredients" })))
      .lean();

    const daysObj = (plan?.days ?? {}) as Record<string, PopulatedRecipe | null | undefined>;
    return successResponse({
      days: daysObj,
      groceryList: buildGroceryList(daysObj),
    });
  } catch {
    return errorResponse("Failed to load meal plan", 500, "MEAL_PLAN_FETCH_FAILED");
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return errorResponse("Unauthorized", 401, "UNAUTHORIZED");

    const body = await req.json();
    const day = String(body?.day ?? "") as MealDay;
    const recipeId = body?.recipeId ? String(body.recipeId) : null;

    if (!MEAL_DAYS.includes(day)) {
      return errorResponse("Invalid day of week", 400, "VALIDATION_ERROR");
    }

    await connectDB();

    if (recipeId) {
      if (!mongoose.Types.ObjectId.isValid(recipeId)) {
        return errorResponse("Invalid recipe ID", 400, "INVALID_RECIPE_ID");
      }
      const owned = await Recipe.findOne({ _id: recipeId, createdBy: user._id }).select("_id");
      if (!owned) {
        return errorResponse("Recipe not found", 404, "RECIPE_NOT_FOUND");
      }
    }

    const updated = await MealPlan.findOneAndUpdate(
      { userId: user._id },
      { $set: { [`days.${day}`]: recipeId ? new mongoose.Types.ObjectId(recipeId) : null } },
      { upsert: true, new: true }
    )
      .populate(MEAL_DAYS.map((d) => ({ path: `days.${d}`, select: "name ingredients" })))
      .lean();

    const daysObj = (updated?.days ?? {}) as Record<string, PopulatedRecipe | null | undefined>;
    return successResponse({
      days: daysObj,
      groceryList: buildGroceryList(daysObj),
    });
  } catch {
    return errorResponse("Failed to update meal plan", 500, "MEAL_PLAN_UPDATE_FAILED");
  }
}
