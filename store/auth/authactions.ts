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
  UPLOAD_PROFILEPIC_REQUEST,
  UPLOAD_PROFILEPIC_SUCCESS,
  UPLOAD_PROFILEPIC_FAILURE,
  CHANGE_PASSWORD_REQUEST,
  CHANGE_PASSWORD_SUCCESS,
  CHANGE_PASSWORD_FAILURE,
  CLEAR_PASSWORD_MESSAGES,
} from "./authtypes";

import axios from "axios";
import { AppDispatch } from "@/store/store";
import { IAuthUser } from "./authreducers";
import { getErrorMessage } from "@/lib/error-message";

import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "@/utils/firebaseConfig";

const unwrapApiData = <T,>(responseData: unknown): T => {
  if (responseData && typeof responseData === "object" && "data" in responseData) {
    return (responseData as { data: T }).data;
  }

  return responseData as T;
};

type AuthApiPayload = { message?: string; user?: IAuthUser & { password?: string } };

/* -------------------------------------------------------------------------- */
/*                               LOGIN ACTION                                  */
/* -------------------------------------------------------------------------- */
export const loginRequest =
  (email: string, password: string) => async (dispatch: AppDispatch) => {
    try {
      dispatch({ type: LOGIN_REQUEST });

      const { data } = await axios.post(
        `/api/auth/login`,
        { email, password },
        { withCredentials: true }
      );

      const payload = unwrapApiData<AuthApiPayload>(data);

      if (payload?.user) {
        const safeUser = { ...payload.user };
        delete safeUser.password;

        localStorage.setItem("loginUser", JSON.stringify(safeUser));

        dispatch({ type: LOGIN_SUCCESS, payload: safeUser });
      } else {
        dispatch({
          type: LOGIN_FAILURE,
          payload: payload?.message || "Unexpected login response",
        });
      }
    } catch (error: unknown) {
      dispatch({
        type: LOGIN_FAILURE,
        payload: getErrorMessage(error, "Login failed"),
      });
    }
  };

/* -------------------------------------------------------------------------- */
/*                              REGISTER ACTION                                */
/* -------------------------------------------------------------------------- */
export const registerUser =
  (name: string, email: string, password: string) =>
  async (dispatch: AppDispatch) => {
    try {
      dispatch({ type: REGISTER_REQUEST });

      const { data } = await axios.post(
        `/api/auth/signup`,
        { name, email, password },
        { withCredentials: true }
      );

      const payload = unwrapApiData<AuthApiPayload>(data);

      if (payload?.user) {
        const safeUser = { ...payload.user };
        delete safeUser.password;

        localStorage.setItem("loginUser", JSON.stringify(safeUser));

        dispatch({ type: REGISTER_SUCCESS, payload: safeUser });
      } else {
        dispatch({
          type: REGISTER_FAILURE,
          payload: payload?.message || "Unexpected registration response",
        });
      }
    } catch (error: unknown) {
      dispatch({
        type: REGISTER_FAILURE,
        payload: getErrorMessage(error, "Registration failed"),
      });
    }
  };

/* -------------------------------------------------------------------------- */
/*                                 LOGOUT                                      */
/* -------------------------------------------------------------------------- */
export const logoutUser = (router: { push: (href: string) => void }) => async (dispatch: AppDispatch) => {
  try {
    dispatch({ type: LOGOUT_REQUEST });

    await axios.post(`/api/auth/logout`, {}, { withCredentials: true });

    localStorage.removeItem("loginUser");

    dispatch({ type: LOGOUT_SUCCESS });
    router.push("/auth");
  } catch (error: unknown) {
    dispatch({
      type: LOGOUT_FAILURE,
      payload: getErrorMessage(error, "Logout failed"),
    });
  }
};

/* -------------------------------------------------------------------------- */
/*                           UPLOAD PROFILE PICTURE                             */
/* -------------------------------------------------------------------------- */
export const uploadProfilePic = (file: File) => async (dispatch: AppDispatch) => {
  try {
    dispatch({ type: UPLOAD_PROFILEPIC_REQUEST });

    const fileRef = ref(storage, `profilepics/${Date.now()}-${file.name}`);
    const snapshot = await uploadBytes(fileRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);

    await axios.put(
      `/api/profile/update-profile-pic`,
      { profilepic: downloadURL },
      { withCredentials: true }
    );

    dispatch({
      type: UPLOAD_PROFILEPIC_SUCCESS,
      payload: { profilepic: downloadURL },
    });

    const storedUser = JSON.parse(localStorage.getItem("loginUser") || "{}");
    storedUser.profilepic = downloadURL;
    localStorage.setItem("loginUser", JSON.stringify(storedUser));
  } catch (error: unknown) {
    dispatch({
      type: UPLOAD_PROFILEPIC_FAILURE,
      payload: getErrorMessage(error, "Profile pic update failed"),
    });
  }
};

/* -------------------------------------------------------------------------- */
/*                              CHANGE PASSWORD                                */
/* -------------------------------------------------------------------------- */
export const changePassword =
  (currentPassword: string, newPassword: string, confirmPassword: string) =>
  async (dispatch: AppDispatch) => {
    try {
      dispatch({ type: CHANGE_PASSWORD_REQUEST });

      const { data } = await axios.post(
        "/api/auth/change-password",
        { currentPassword, newPassword, confirmPassword },
        { withCredentials: true }
      );

      const payload = unwrapApiData<{ message?: string }>(data);

      dispatch({
        type: CHANGE_PASSWORD_SUCCESS,
        payload: payload?.message,
      });

      return payload?.message;
    } catch (error: unknown) {
      const message = getErrorMessage(error, "Password update failed");
      dispatch({
        type: CHANGE_PASSWORD_FAILURE,
        payload: message,
      });
      throw new Error(message);
    }
  };

export const clearPasswordMessages = () => (dispatch: AppDispatch) =>
  dispatch({ type: CLEAR_PASSWORD_MESSAGES });

/* -------------------------------------------------------------------------- */
/*                           RESTORE SESSION (Persist Login)                   */
/* -------------------------------------------------------------------------- */
export const restoreSession = () => async (dispatch: AppDispatch) => {
  try {
    dispatch({ type: LOGIN_REQUEST });

    const res = await fetch("/api/auth/me", {
      credentials: "include",
    });

    if (!res.ok) throw new Error("Not logged in");

    const responseData = await res.json();
    const payload = unwrapApiData<{ user?: IAuthUser }>(responseData);
    const { user } = payload || {};

    if (!user) throw new Error("Invalid session");

    dispatch({ type: LOGIN_SUCCESS, payload: user });

    localStorage.setItem("loginUser", JSON.stringify(user));
  } catch {
    dispatch({ type: LOGOUT_SUCCESS });
    localStorage.removeItem("loginUser");
  }
};
