import { beforeEach, describe, expect, it, vi } from "vitest";

const axiosMocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("axios", async (importOriginal) => {
  const actual = await importOriginal<typeof import("axios")>();
  return {
    ...actual,
    default: {
      ...actual.default,
      get: axiosMocks.get,
      post: axiosMocks.post,
      put: axiosMocks.put,
      delete: axiosMocks.delete,
      isAxiosError: actual.default.isAxiosError,
    },
  };
});

import * as authActions from "@/store/auth/authactions";
import * as authUsersActions from "@/store/authusers/authusersactions";
import * as bookmarkActions from "@/store/bookmarks/actions";
import * as recipeActions from "@/store/recipies/recipiesactions";

describe("Redux thunks", () => {
  const dispatch = vi.fn();

  beforeEach(() => {
    dispatch.mockReset();
    localStorage.clear();
    axiosMocks.get.mockReset();
    axiosMocks.post.mockReset();
    axiosMocks.put.mockReset();
    axiosMocks.delete.mockReset();
  });

  it("handles auth thunks (login, register, logout, changePassword, restoreSession)", async () => {
    axiosMocks.post.mockResolvedValueOnce({ data: { data: { user: { _id: "1", name: "Ada" } } } });
    await authActions.loginRequest("a@b.com", "Pass!123")(dispatch);
    expect(localStorage.getItem("loginUser")).toContain("Ada");

    axiosMocks.post.mockRejectedValueOnce(new Error("Invalid"));
    await authActions.loginRequest("a@b.com", "bad")(dispatch);

    axiosMocks.post.mockResolvedValueOnce({ data: { data: { user: { _id: "2", name: "Bob" } } } });
    await authActions.registerUser("Bob", "b@b.com", "Pass!123")(dispatch);

    axiosMocks.post.mockRejectedValueOnce(new Error("Exists"));
    await authActions.registerUser("Bob", "b@b.com", "Pass!123")(dispatch);

    const router = { push: vi.fn() };
    axiosMocks.post.mockResolvedValueOnce({});
    await authActions.logoutUser(router)(dispatch);
    expect(router.push).toHaveBeenCalledWith("/auth");

    axiosMocks.post.mockRejectedValueOnce(new Error("Logout err"));
    await authActions.logoutUser(router)(dispatch);

    axiosMocks.post.mockResolvedValueOnce({ data: { data: { message: "Updated" } } });
    await authActions.changePassword("old", "new", "new")(dispatch);

    axiosMocks.post.mockRejectedValueOnce(new Error("Wrong old"));
    await expect(authActions.changePassword("old", "new", "new")(dispatch)).rejects.toThrow("Wrong old");

    authActions.clearPasswordMessages()(dispatch);

    axiosMocks.get.mockResolvedValueOnce({ data: { data: { user: { _id: "1" } } } });
    await authActions.restoreSession()(dispatch);
    axiosMocks.get.mockResolvedValueOnce({ data: { user: null } });
    await authActions.restoreSession()(dispatch);
    axiosMocks.post.mockResolvedValueOnce({ data: { user: null } });
    await authActions.loginRequest("a@b.com", "Pass!123")(dispatch);
    axiosMocks.post.mockResolvedValueOnce({ data: { user: null } });
    await authActions.registerUser("Bob", "b@b.com", "Pass!123")(dispatch);

    axiosMocks.get.mockRejectedValueOnce(new Error("No session"));
    await authActions.restoreSession()(dispatch);
    expect(dispatch).toHaveBeenCalled();
  });

  it("handles authUsers thunks (fetch, add, update, remove)", async () => {
    axiosMocks.get.mockResolvedValueOnce({ data: { data: [], meta: { total: 0 } } });
    await authUsersActions.fetchAuthUsers(1, 10, "")(dispatch);
    axiosMocks.get.mockRejectedValueOnce(new Error("Err"));
    await authUsersActions.fetchAuthUsers(1, 10, "q")(dispatch);

    axiosMocks.post.mockResolvedValueOnce({ data: { data: { _id: "u1" } } });
    await authUsersActions.addAuthUser({ name: "A", email: "a@b.c" })(dispatch);
    axiosMocks.post.mockRejectedValueOnce(new Error("Err"));
    await expect(authUsersActions.addAuthUser({ name: "A", email: "a@b.c" })(dispatch)).rejects.toThrow();

    axiosMocks.put.mockResolvedValueOnce({ data: { data: { _id: "u1" } } });
    await authUsersActions.updateAuthUser("u1", { name: "B", email: "a@b.c" })(dispatch);
    axiosMocks.put.mockRejectedValueOnce(new Error("Err"));
    await expect(authUsersActions.updateAuthUser("u1", { name: "B", email: "a@b.c" })(dispatch)).rejects.toThrow();

    axiosMocks.delete.mockResolvedValueOnce({});
    await authUsersActions.removeAuthUser("u1")(dispatch);
    axiosMocks.delete.mockRejectedValueOnce(new Error("Err"));
    await expect(authUsersActions.removeAuthUser("u1")(dispatch)).rejects.toThrow("Err");
  });

  it("handles bookmark thunks (fetch, add, update, toggleFavorite, delete, search)", async () => {
    expect(bookmarkActions.searchBookmarks("test").payload).toBe("test");

    axiosMocks.get.mockResolvedValueOnce({ data: { data: [{ _id: "b1" }], meta: { total: 1 } } });
    await bookmarkActions.fetchBookmarks(1, 6, "q", "recent")(dispatch);
    axiosMocks.get.mockRejectedValueOnce(new Error("Err"));
    await bookmarkActions.fetchBookmarks(1, 6)(dispatch);

    axiosMocks.post.mockResolvedValueOnce({ data: { data: { _id: "b2" } } });
    await bookmarkActions.addBookmark({ title: "T", link: "https://a.com" })(dispatch);
    axiosMocks.post.mockRejectedValueOnce(new Error("Err"));
    expect(await bookmarkActions.addBookmark({ title: "T" })(dispatch)).toBe(false);

    axiosMocks.put.mockResolvedValueOnce({ data: { data: { _id: "b2" } } });
    await bookmarkActions.updateBookmark("b2", { title: "T2" })(dispatch);
    axiosMocks.put.mockRejectedValueOnce(new Error("Err"));
    expect(await bookmarkActions.updateBookmark("b2", { title: "T2" })(dispatch)).toBe(false);

    axiosMocks.put.mockResolvedValueOnce({ data: { data: { _id: "b2", favorite: true } } });
    await bookmarkActions.toggleFavorite("b2", true)(dispatch);
    axiosMocks.put.mockRejectedValueOnce(new Error("Err"));
    await bookmarkActions.toggleFavorite("b2", false)(dispatch);

    axiosMocks.delete.mockResolvedValueOnce({});
    await bookmarkActions.deleteBookmark("b2")(dispatch);
    axiosMocks.delete.mockRejectedValueOnce(new Error("Err"));
    await bookmarkActions.deleteBookmark("b2")(dispatch);
  });

  it("handles recipe thunks (fetch, add, update, remove)", async () => {
    axiosMocks.get.mockResolvedValueOnce({ data: { data: [] } });
    await recipeActions.fetchRecipes()(dispatch);
    axiosMocks.get.mockRejectedValueOnce(new Error("Err"));
    await recipeActions.fetchRecipes()(dispatch);

    axiosMocks.post.mockResolvedValueOnce({ data: { data: { _id: "r1" } } });
    await recipeActions.addRecipe({ name: "Pasta", description: "", imagePath: "", ingredients: [] })(dispatch);
    axiosMocks.post.mockRejectedValueOnce(new Error("Err"));
    await expect(recipeActions.addRecipe({ name: "Pasta", description: "", imagePath: "", ingredients: [] })(dispatch)).rejects.toThrow();

    axiosMocks.put.mockResolvedValueOnce({ data: { data: { _id: "r1", name: "Penne" } } });
    await recipeActions.updateRecipe("r1", { name: "Penne", description: "", imagePath: "", ingredients: [] })(dispatch);
    axiosMocks.put.mockRejectedValueOnce(new Error("Err"));
    await expect(recipeActions.updateRecipe("r1", { name: "Penne", description: "", imagePath: "", ingredients: [] })(dispatch)).rejects.toThrow();

    axiosMocks.delete.mockResolvedValueOnce({});
    await recipeActions.removeRecipe("r1")(dispatch);
    axiosMocks.delete.mockRejectedValueOnce(new Error("Err"));
    await recipeActions.removeRecipe("r1")(dispatch);
  });
});
