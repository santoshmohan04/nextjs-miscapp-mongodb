import axios from "axios";
import { AppDispatch } from "@/store/store";
import { Bookmark } from "./types";
import {
  FETCH_BOOKMARKS,
  FETCH_BOOKMARKS_SUCCESS,
  FETCH_BOOKMARKS_FAIL,
  ADD_BOOKMARK,
  ADD_BOOKMARK_SUCCESS,
  ADD_BOOKMARK_FAIL,
  UPDATE_BOOKMARK,
  UPDATE_BOOKMARK_SUCCESS,
  UPDATE_BOOKMARK_FAIL,
  DELETE_BOOKMARK,
  DELETE_BOOKMARK_SUCCESS,
  DELETE_BOOKMARK_FAIL,
  SEARCH_BOOKMARKS,
} from "./types";

type BookmarkApiResponse<T> = {
  data: T;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    count?: number;
  };
  error?: { message?: string };
};

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<BookmarkApiResponse<unknown>>(error)) {
    return error.response?.data?.error?.message ?? error.message;
  }
  return error instanceof Error ? error.message : "Bookmark request failed";
}

// 🔍 Search Bookmark
export const searchBookmarks = (keyword: string) => ({
  type: SEARCH_BOOKMARKS,
  payload: keyword,
});

// ⭐ Toggle Favorite Bookmark
export const toggleFavorite = (id: string, favorite: boolean) => {
  return async (dispatch: AppDispatch) => {
    dispatch({ type: UPDATE_BOOKMARK });
    try {
      const res = await axios.put<BookmarkApiResponse<Bookmark>>(`/api/bookmarks/${id}`, { favorite });
      dispatch({ type: UPDATE_BOOKMARK_SUCCESS, payload: res.data.data });
      return true;
    } catch (error: unknown) {
      dispatch({
        type: UPDATE_BOOKMARK_FAIL,
        payload: getErrorMessage(error),
      });
      return false;
    }
  };
};

// 📌 Fetch Bookmarks
export const fetchBookmarks = (
  page = 1,
  limit = 10,
  search = "",
  sort = "recent",
  signal?: AbortSignal
) => {
  return async (dispatch: AppDispatch) => {
    dispatch({ type: FETCH_BOOKMARKS });

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        search,
        sort,
      });
      const res = await axios.get<BookmarkApiResponse<Bookmark[]>>(`/api/bookmarks?${params.toString()}`, { signal });
      dispatch({
        type: FETCH_BOOKMARKS_SUCCESS,
        payload: { items: res.data.data, meta: res.data.meta },
      });
    } catch (error: unknown) {
      if (signal?.aborted || axios.isCancel(error)) return;
      dispatch({
        type: FETCH_BOOKMARKS_FAIL,
        payload: getErrorMessage(error),
      });
    }
  };
};

// ➕ Add Bookmark
export const addBookmark = (data: Partial<Bookmark>) => {
  return async (dispatch: AppDispatch) => {
    dispatch({ type: ADD_BOOKMARK });

    try {
      const res = await axios.post<BookmarkApiResponse<Bookmark>>("/api/bookmarks", data);
      dispatch({
        type: ADD_BOOKMARK_SUCCESS,
        payload: res.data.data,
      });
      return true;
    } catch (error: unknown) {
      dispatch({
        type: ADD_BOOKMARK_FAIL,
        payload: getErrorMessage(error),
      });
      return false;
    }
  };
};

// ✏ Update Bookmark
export const updateBookmark = (id: string, data: Partial<Bookmark>) => {
  return async (dispatch: AppDispatch) => {
    dispatch({ type: UPDATE_BOOKMARK });

    try {
      const res = await axios.put<BookmarkApiResponse<Bookmark>>(`/api/bookmarks/${id}`, data);
      dispatch({
        type: UPDATE_BOOKMARK_SUCCESS,
        payload: res.data.data,
      });
      return true;
    } catch (error: unknown) {
      dispatch({
        type: UPDATE_BOOKMARK_FAIL,
        payload: getErrorMessage(error),
      });
      return false;
    }
  };
};

// 🗑 Delete Bookmark
export const deleteBookmark = (id: string) => {
  return async (dispatch: AppDispatch) => {
    dispatch({ type: DELETE_BOOKMARK });

    try {
      await axios.delete(`/api/bookmarks/${id}`);
      dispatch({
        type: DELETE_BOOKMARK_SUCCESS,
        payload: id,
      });
      return true;
    } catch (error: unknown) {
      dispatch({
        type: DELETE_BOOKMARK_FAIL,
        payload: getErrorMessage(error),
      });
      return false;
    }
  };
};
