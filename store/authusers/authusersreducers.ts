import {
  FETCH_AUTHUSERS,
  FETCH_AUTHUSERS_SUCCESS,
  FETCH_AUTHUSERS_FAILURE,
  ADD_AUTHUSER,
  ADD_AUTHUSER_SUCCESS,
  ADD_AUTHUSER_FAILURE,
  UPDATE_AUTHUSER,
  UPDATE_AUTHUSER_SUCCESS,
  UPDATE_AUTHUSER_FAILURE,
  REMOVE_AUTHUSER,
  REMOVE_AUTHUSER_SUCCESS,
  REMOVE_AUTHUSER_FAILURE,
} from "./authuserstypes";

interface AuthUser {
  _id: string;
  name: string;
  email: string;
  profilepic?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface AuthUsersState {
  users: AuthUser[];
  meta?: { total: number; page: number; limit: number };
  loading: boolean;
  error: string | null;
}

type AuthUsersAction = { type: string; payload?: unknown };

const initialState: AuthUsersState = {
  users: [],
  loading: false,
  error: null,
};

const authUsersReducer = (
  state = initialState,
  action: AuthUsersAction
): AuthUsersState => {
  switch (action.type) {
    case FETCH_AUTHUSERS:
      return { ...state, loading: true, error: null };
    case FETCH_AUTHUSERS_SUCCESS:
      const fetchPayload = action.payload as { data?: AuthUser[]; meta?: AuthUsersState["meta"] };
      return {
        ...state,
        loading: false,
        users: Array.isArray(fetchPayload.data) ? fetchPayload.data : [],
        meta: fetchPayload.meta,
      };
    case FETCH_AUTHUSERS_FAILURE:
      return { ...state, loading: false, error: String(action.payload ?? "Failed to fetch users") };

    case ADD_AUTHUSER:
      return { ...state, loading: true, error: null };
    case ADD_AUTHUSER_SUCCESS:
      const createdUser = action.payload as AuthUser;
      return {
        ...state,
        loading: false,
        users: [createdUser, ...state.users],
      };
    case ADD_AUTHUSER_FAILURE:
      return { ...state, loading: false, error: String(action.payload ?? "Failed to add user") };

    case UPDATE_AUTHUSER:
      return { ...state, loading: true, error: null };
    case UPDATE_AUTHUSER_SUCCESS:
      const updatedUser = action.payload as AuthUser;
      return {
        ...state,
        users: state.users.map((u) =>
          u._id === updatedUser._id ? { ...u, ...updatedUser } : u
        ),
      };
    case UPDATE_AUTHUSER_FAILURE:
      return { ...state, loading: false, error: String(action.payload ?? "Failed to update user") };

    case REMOVE_AUTHUSER:
      return { ...state, loading: true, error: null };
    case REMOVE_AUTHUSER_SUCCESS:
      return {
        ...state,
        loading: false,
        users: state.users.filter((u) => u._id !== String(action.payload)),
      };
    case REMOVE_AUTHUSER_FAILURE:
      return { ...state, loading: false, error: String(action.payload ?? "Failed to delete user") };

    default:
      return state;
  }
};

export default authUsersReducer;
