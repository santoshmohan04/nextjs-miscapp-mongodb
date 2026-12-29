import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import { errorResponse, successResponse } from "@/lib/api-response";
import AuthUser from "@/models/User";

const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*[!@#$%^&*]).{8,}$/;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!token) {
      return errorResponse("Reset token is required", 400, "VALIDATION_ERROR");
    }
    if (!PASSWORD_REGEX.test(password)) {
      return errorResponse(
        "Password must be at least 8 characters with 1 uppercase letter and 1 special character (!@#$%^&*)",
        400,
        "VALIDATION_ERROR"
      );
    }

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    await connectDB();
    const user = await AuthUser.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select("+resetPasswordToken +resetPasswordExpires");

    if (!user) {
      return errorResponse("Reset token is invalid or expired", 400, "INVALID_RESET_TOKEN");
    }

    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();

    return successResponse({ message: "Password has been reset successfully." });
  } catch {
    return errorResponse("Failed to reset password", 500, "RESET_PASSWORD_FAILED");
  }
}
