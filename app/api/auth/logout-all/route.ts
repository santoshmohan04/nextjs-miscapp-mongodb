import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import AuthUser from "@/models/User";

export async function POST() {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return errorResponse("Unauthorized", 401, "UNAUTHORIZED");
    }

    await connectDB();
    await AuthUser.findByIdAndUpdate(sessionUser._id, {
      $inc: { tokenVersion: 1 },
    });

    const res = successResponse({ message: "Signed out of all sessions" });
    res.cookies.set("token", "", {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return res instanceof NextResponse ? res : res;
  } catch {
    return errorResponse("Failed to sign out all sessions", 500, "LOGOUT_ALL_FAILED");
  }
}
