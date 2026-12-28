import { describe, expect, it } from "vitest";
import recipeReducer from "@/store/recipies/recipiesreducers";
import { FETCH_RECIPES, FETCH_RECIPES_FAILURE, FETCH_RECIPES_SUCCESS } from "@/store/recipies/recipiestypes";

describe("recipe reducer", () => {
  it("ends loading and exposes the error after a failed fetch", () => {
    const loading = recipeReducer(undefined, { type: FETCH_RECIPES });
    const failed = recipeReducer(loading, { type: FETCH_RECIPES_FAILURE, payload: "offline" });
    expect(failed.loading).toBe(false);
    expect(failed.error).toBe("offline");
  });

  it("normalizes successful list payloads", () => {
    const loaded = recipeReducer(undefined, { type: FETCH_RECIPES_SUCCESS, payload: [] });
    expect(loaded.recipes).toEqual([]);
    expect(loaded.loading).toBe(false);
  });
});
