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
  Bookmark,
} from "./types";

export interface BookmarkState {
  list: Bookmark[];
  loading: boolean;
  error: string | null;
  searchTerm: string;
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    count: number;
  };
}

const initialState: BookmarkState = {
  list: [],
  loading: false,
  error: null,
  searchTerm: "",
  meta: {
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    count: 0,
  },
};

type BookmarkAction = { type: string; payload?: unknown };

export default function bookmarksReducer(
  state: BookmarkState = initialState,
  action: BookmarkAction
): BookmarkState {
  switch (action.type) {
    /**
     * FETCH
     */
    case FETCH_BOOKMARKS:
      return { ...state, loading: true, error: null };

    case FETCH_BOOKMARKS_SUCCESS:
      const fetchPayload = action.payload as {
        items?: unknown;
        meta?: BookmarkState["meta"];
      } | undefined;
      return {
        ...state,
        loading: false,
        list: Array.isArray(fetchPayload?.items) ? fetchPayload.items as Bookmark[] : [],
        meta: fetchPayload?.meta ? { ...state.meta, ...fetchPayload.meta } : state.meta,
      };

    case FETCH_BOOKMARKS_FAIL:
      return { ...state, loading: false, error: String(action.payload ?? "Failed to fetch bookmarks") };

    /**
     * CREATE
     */
    case ADD_BOOKMARK:
      return { ...state, loading: true, error: null };

    case ADD_BOOKMARK_SUCCESS:
      const addedBookmark = action.payload as Bookmark;
      return {
        ...state,
        loading: false,
        list: [addedBookmark, ...state.list],
        meta: { ...state.meta, total: state.meta.total + 1 }, // update total
      };

    case ADD_BOOKMARK_FAIL:
      return { ...state, loading: false, error: String(action.payload ?? "Failed to add bookmark") };

    /**
     * UPDATE
     */
    case UPDATE_BOOKMARK:
      return { ...state, loading: true, error: null };

    case UPDATE_BOOKMARK_SUCCESS:
      const updatedBookmark = action.payload as Bookmark;
      return {
        ...state,
        loading: false,
        list: state.list.map((b: Bookmark) =>
          b._id === updatedBookmark._id ? updatedBookmark : b
        ),
      };

    case UPDATE_BOOKMARK_FAIL:
      return { ...state, loading: false, error: String(action.payload ?? "Failed to update bookmark") };

    /**
     * DELETE
     */
    case DELETE_BOOKMARK:
      return { ...state, loading: true, error: null };

    case DELETE_BOOKMARK_SUCCESS:
      return {
        ...state,
        loading: false,
        list: state.list.filter((b: Bookmark) => b._id !== String(action.payload)),
        meta: { ...state.meta, total: state.meta.total - 1 },
      };

    case DELETE_BOOKMARK_FAIL:
      return { ...state, loading: false, error: String(action.payload ?? "Failed to delete bookmark") };

    /**
     * SEARCH TERM (NO API CALL)
     */
    case SEARCH_BOOKMARKS:
      return { ...state, searchTerm: String(action.payload ?? "") };

    default:
      return state;
  }
}
