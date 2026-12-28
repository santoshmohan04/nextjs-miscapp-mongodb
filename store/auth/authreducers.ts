import {
  LOGIN_FAILURE,
  LOGIN_REQUEST,
  LOGIN_SUCCESS,
  LOGOUT_FAILURE,
  LOGOUT_REQUEST,
  LOGOUT_SUCCESS,
  REGISTER_FAILURE,
  REGISTER_REQUEST,
  REGISTER_SUCCESS,
  UPLOAD_PROFILEPIC_FAILURE,
  UPLOAD_PROFILEPIC_REQUEST,
  UPLOAD_PROFILEPIC_SUCCESS,
  CHANGE_PASSWORD_REQUEST,
  CHANGE_PASSWORD_SUCCESS,
  CHANGE_PASSWORD_FAILURE,
  CLEAR_PASSWORD_MESSAGES,
} from "./authtypes";

export interface IAuthUser {
  _id?: string;
  name?: string;
  email?: string;
  profilepic?: string;
  avatarKey?: string;
  role?: "admin" | "user";
  createdAt?: string;
  updatedAt?: string;
}

type AuthState = {
  isAuthenticated: boolean;
  user: IAuthUser | null;
  loading: boolean;
  error: string | null;
  successMessage: string | null;
};

const initialState: AuthState = {
  isAuthenticated: false,
  user: null,
  loading: true,
  error: null,
  successMessage: null,
};

type AuthAction = { type: string; payload?: unknown };

const authReducer = (state = initialState, action: AuthAction): AuthState => {
  switch (action.type) {
    /* --------------------------------- LOGIN --------------------------------- */
    case LOGIN_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case LOGIN_SUCCESS:
      return {
        ...state,
        loading: false,
        isAuthenticated: true,
        user: action.payload as IAuthUser,
        error: null,
      };

    case LOGIN_FAILURE:
      return {
        ...state,
        loading: false,
        error: String(action.payload ?? "Login failed"),
      };

    /* --------------------------------- LOGOUT -------------------------------- */
    case LOGOUT_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case LOGOUT_SUCCESS:
      return {
        ...state,
        loading: false,
        isAuthenticated: false,
        user: null,
        error: null,
      };

    case LOGOUT_FAILURE:
      return {
        ...state,
        loading: false,
        error: String(action.payload ?? "Logout failed"),
      };

    /* ------------------------------- REGISTER -------------------------------- */
    case REGISTER_REQUEST:
      return { ...state, loading: true, error: null };

    case REGISTER_SUCCESS:
      return {
        ...state,
        loading: false,
        isAuthenticated: true,
        user: action.payload as IAuthUser,
        error: null,
      };

    case REGISTER_FAILURE:
      return { ...state, loading: false, error: String(action.payload ?? "Registration failed") };

    /* --------------------------- UPLOAD PROFILE PIC --------------------------- */
    case UPLOAD_PROFILEPIC_REQUEST:
      return { ...state, loading: true, error: null };

    case UPLOAD_PROFILEPIC_SUCCESS:
      return {
        ...state,
        loading: false,
        user: state.user
          ? { ...state.user, profilepic: (action.payload as { profilepic?: string }).profilepic }
          : null,
        successMessage: "Profile picture updated",
      };

    case UPLOAD_PROFILEPIC_FAILURE:
      return { ...state, loading: false, error: String(action.payload ?? "Profile picture update failed") };

    /* ----------------------------- CHANGE PASSWORD ---------------------------- */
    case CHANGE_PASSWORD_REQUEST:
      return { ...state, loading: true, error: null, successMessage: null };

    case CHANGE_PASSWORD_SUCCESS:
      return {
        ...state,
        loading: false,
        successMessage: typeof action.payload === "string" ? action.payload : null,
        error: null,
      };

    case CHANGE_PASSWORD_FAILURE:
      return {
        ...state,
        loading: false,
        error: String(action.payload ?? "Password update failed"),
        successMessage: null,
      };

    /* ------------------------ CLEAR PASSWORD MESSAGES ------------------------ */
    case CLEAR_PASSWORD_MESSAGES:
      return { ...state, successMessage: null, error: null };

    /* --------------------------------- DEFAULT -------------------------------- */
    default:
      return state;
  }
};

export default authReducer;
