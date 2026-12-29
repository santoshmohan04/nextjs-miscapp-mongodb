import { describe, expect, it } from "vitest";
import authReducer from "@/store/auth/authreducers";
import * as AT from "@/store/auth/authtypes";
import authUsersReducer from "@/store/authusers/authusersreducers";
import * as AUT from "@/store/authusers/authuserstypes";
import bookmarksReducer from "@/store/bookmarks/reducers";
import * as BT from "@/store/bookmarks/types";
import recipeReducer, { type Recipe } from "@/store/recipies/recipiesreducers";
import * as RT from "@/store/recipies/recipiestypes";

describe("authReducer", () => {
  it("handles login, register, logout, profilepic, and password actions", () => {
    let state = authReducer(undefined, { type: AT.LOGIN_REQUEST });
    expect(state.loading).toBe(true);

    state = authReducer(state, { type: AT.LOGIN_SUCCESS, payload: { _id: "1", name: "Ada" } });
    expect(state.isAuthenticated).toBe(true);
    expect(state.user?.name).toBe("Ada");

    state = authReducer(state, { type: AT.LOGIN_FAILURE, payload: "Bad login" });
    expect(state.error).toBe("Bad login");

    state = authReducer(state, { type: AT.REGISTER_REQUEST });
    state = authReducer(state, { type: AT.REGISTER_SUCCESS, payload: { _id: "2", name: "Grace" } });
    expect(state.user?.name).toBe("Grace");
    state = authReducer(state, { type: AT.REGISTER_FAILURE, payload: "Bad reg" });
    expect(state.error).toBe("Bad reg");

    state = authReducer(state, { type: AT.UPLOAD_PROFILEPIC_REQUEST });
    state = authReducer(state, { type: AT.UPLOAD_PROFILEPIC_SUCCESS, payload: { profilepic: "pic.png" } });
    expect(state.user?.profilepic).toBe("pic.png");
    state = authReducer(state, { type: AT.UPLOAD_PROFILEPIC_FAILURE, payload: "Upload err" });
    expect(state.error).toBe("Upload err");

    state = authReducer(state, { type: AT.CHANGE_PASSWORD_REQUEST });
    state = authReducer(state, { type: AT.CHANGE_PASSWORD_SUCCESS, payload: "Changed!" });
    expect(state.successMessage).toBe("Changed!");
    state = authReducer(state, { type: AT.CHANGE_PASSWORD_FAILURE, payload: "Pw err" });
    expect(state.error).toBe("Pw err");
    state = authReducer(state, { type: AT.CLEAR_PASSWORD_MESSAGES });
    expect(state.error).toBeNull();
    expect(state.successMessage).toBeNull();

    state = authReducer(state, { type: AT.LOGOUT_REQUEST });
    state = authReducer(state, { type: AT.LOGOUT_FAILURE, payload: "Logout err" });
    expect(state.error).toBe("Logout err");
    state = authReducer(state, { type: AT.LOGOUT_SUCCESS });
    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
    // null user on profilepic + unknown action default branch
    state = authReducer(state, { type: AT.UPLOAD_PROFILEPIC_SUCCESS, payload: { profilepic: "x.png" } });
    expect(state.user).toBeNull();
    expect(authReducer(state, { type: "UNKNOWN_ACTION" })).toEqual(state);
  });
});

describe("authUsersReducer", () => {
  it("handles fetch, add, update, and remove user actions", () => {
    let state = authUsersReducer(undefined, { type: AUT.FETCH_AUTHUSERS });
    state = authUsersReducer(state, {
      type: AUT.FETCH_AUTHUSERS_SUCCESS,
      payload: { data: [{ _id: "u1", name: "Ada", email: "a@b.c", role: "user" }], meta: { total: 1, page: 1, limit: 10 } },
    });
    expect(state.users).toHaveLength(1);
    state = authUsersReducer(state, { type: AUT.FETCH_AUTHUSERS_FAILURE, payload: "Fetch err" });
    expect(state.error).toBe("Fetch err");

    state = authUsersReducer(state, { type: AUT.ADD_AUTHUSER });
    state = authUsersReducer(state, {
      type: AUT.ADD_AUTHUSER_SUCCESS,
      payload: { _id: "u2", name: "Bob", email: "b@b.c", role: "user" },
    });
    expect(state.users).toHaveLength(2);
    state = authUsersReducer(state, { type: AUT.ADD_AUTHUSER_FAILURE, payload: "Add err" });
    expect(state.error).toBe("Add err");

    state = authUsersReducer(state, { type: AUT.UPDATE_AUTHUSER });
    state = authUsersReducer(state, {
      type: AUT.UPDATE_AUTHUSER_SUCCESS,
      payload: { _id: "u2", name: "Bobby" },
    });
    expect(state.users[0].name).toBe("Bobby");
    state = authUsersReducer(state, { type: AUT.UPDATE_AUTHUSER_FAILURE, payload: "Upd err" });
    expect(state.error).toBe("Upd err");

    state = authUsersReducer(state, { type: AUT.REMOVE_AUTHUSER });
    state = authUsersReducer(state, { type: AUT.REMOVE_AUTHUSER_SUCCESS, payload: "u2" });
    expect(state.users).toHaveLength(1);
    state = authUsersReducer(state, { type: AUT.REMOVE_AUTHUSER_FAILURE, payload: "Del err" });
    expect(state.error).toBe("Del err");
    expect(authUsersReducer(state, { type: "UNKNOWN" })).toEqual(state);
  });
});

describe("bookmarksReducer", () => {
  it("handles fetch, add, update, delete, and search actions", () => {
    let state = bookmarksReducer(undefined, { type: BT.FETCH_BOOKMARKS });
    state = bookmarksReducer(state, {
      type: BT.FETCH_BOOKMARKS_SUCCESS,
      payload: { items: [{ _id: "b1", title: "Docs", link: "https://a.com" }], meta: { total: 1, page: 1, limit: 6, totalPages: 1, count: 1 } },
    });
    expect(state.list).toHaveLength(1);
    state = bookmarksReducer(state, { type: BT.FETCH_BOOKMARKS_FAIL, payload: "Fetch fail" });
    expect(state.error).toBe("Fetch fail");

    state = bookmarksReducer(state, { type: BT.ADD_BOOKMARK });
    state = bookmarksReducer(state, {
      type: BT.ADD_BOOKMARK_SUCCESS,
      payload: { _id: "b2", title: "Blog", link: "https://b.com" },
    });
    expect(state.list).toHaveLength(2);
    expect(state.meta.total).toBe(2);
    state = bookmarksReducer(state, { type: BT.ADD_BOOKMARK_FAIL, payload: "Add fail" });
    expect(state.error).toBe("Add fail");

    state = bookmarksReducer(state, { type: BT.UPDATE_BOOKMARK });
    state = bookmarksReducer(state, {
      type: BT.UPDATE_BOOKMARK_SUCCESS,
      payload: { _id: "b2", title: "Blog 2", link: "https://b.com", favorite: true },
    });
    expect(state.list[0].title).toBe("Blog 2");
    state = bookmarksReducer(state, { type: BT.UPDATE_BOOKMARK_FAIL, payload: "Upd fail" });
    expect(state.error).toBe("Upd fail");

    state = bookmarksReducer(state, { type: BT.DELETE_BOOKMARK });
    state = bookmarksReducer(state, { type: BT.DELETE_BOOKMARK_SUCCESS, payload: "b2" });
    expect(state.list).toHaveLength(1);
    state = bookmarksReducer(state, { type: BT.DELETE_BOOKMARK_FAIL, payload: "Del fail" });
    expect(state.error).toBe("Del fail");

    state = bookmarksReducer(state, { type: BT.SEARCH_BOOKMARKS, payload: "docs" });
    expect(state.searchTerm).toBe("docs");
    expect(bookmarksReducer(state, { type: "UNKNOWN" })).toEqual(state);
  });
});

describe("recipeReducer CRUD", () => {
  const sample: Recipe = {
    _id: "r1",
    name: "Pasta",
    description: "Yum",
    imagePath: "",
    ingredients: [{ name: "Flour", amount: 1 }],
    createdAt: "",
    updatedAt: "",
    createdBy: "u1",
  };

  it("handles add, update, remove, and failure actions", () => {
    let state = recipeReducer(undefined, { type: RT.ADD_RECIPE });
    state = recipeReducer(state, { type: RT.ADD_RECIPE_SUCCESS, payload: sample });
    expect(state.recipes).toHaveLength(1);
    state = recipeReducer(state, { type: RT.ADD_RECIPE_FAILURE, payload: "Add fail" });
    expect(state.error).toBe("Add fail");

    state = recipeReducer(state, { type: RT.UPDATE_RECIPE });
    state = recipeReducer(state, { type: RT.UPDATE_RECIPE_SUCCESS, payload: { ...sample, name: "Penne" } });
    expect(state.recipes[0].name).toBe("Penne");
    state = recipeReducer(state, { type: RT.UPDATE_RECIPE_FAILURE, payload: "Upd fail" });
    expect(state.error).toBe("Upd fail");

    state = recipeReducer(state, { type: RT.REMOVE_RECIPE });
    state = recipeReducer(state, { type: RT.REMOVE_RECIPE_SUCCESS, payload: "r1" });
    expect(state.recipes).toHaveLength(0);
    state = recipeReducer(state, { type: RT.REMOVE_RECIPE_FAILURE, payload: "Del fail" });
    expect(state.error).toBe("Del fail");
  });
});
