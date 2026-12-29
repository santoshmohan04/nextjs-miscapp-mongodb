import crypto from "node:crypto";
import { connectDB } from "@/lib/mongodb";
import { errorResponse, successResponse } from "@/lib/api-response";
import AuthUser from "@/models/User";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return errorResponse("A valid email address is required", 400, "VALIDATION_ERROR");
    }

    await connectDB();
    const user = await AuthUser.findOne({ email });

    let devResetToken: string | undefined;
    if (user) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

      user.resetPasswordToken = hashedToken;
      user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();

      if (process.env.NODE_ENV !== "production") {
        devResetToken = rawToken;
      }
    }

    return successResponse({
      message: "If an account exists for that email, a password reset link has been generated.",
      ...(devResetToken ? { resetToken: devResetToken } : {}),
    });
  } catch {
    return errorResponse("Failed to process password reset request", 500, "FORGOT_PASSWORD_FAILED");
  }
}
