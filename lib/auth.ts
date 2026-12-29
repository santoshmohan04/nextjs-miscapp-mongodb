import { cookies } from "next/headers";
import { verifyToken } from "./jwt";
import AuthUser from "@/models/User";

export type UserRole = "admin" | "user";

export function requireRole(
  user: { role?: UserRole } | null | undefined,
  role: UserRole
) {
  return !!user && user.role === role;
}

export async function getSessionUser() {
  const token = (await cookies()).get("token")?.value;
  if (!token) return null;

  const decoded = await verifyToken(token);
  if (!decoded) return null;

  const id = decoded.payload.id;
  const user = await AuthUser.findById(id).select("-password");
  if (!user) return null;

  if (
    typeof decoded.payload.tokenVersion === "number" &&
    (user.tokenVersion ?? 0) !== decoded.payload.tokenVersion
  ) {
    return null;
  }

  return user;
}
