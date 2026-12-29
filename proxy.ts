import { jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";

const TOKEN_COOKIE_NAME = "token";
const jwtSecret = process.env.JWT_SECRET;
const jwtSecretKey = jwtSecret ? new TextEncoder().encode(jwtSecret) : null;

async function isAuthenticated(req: NextRequest) {
  const token = req.cookies.get(TOKEN_COOKIE_NAME)?.value;

  if (!token || !jwtSecretKey) return false;

  try {
    await jwtVerify(token, jwtSecretKey);
    return true;
  } catch {
    return false;
  }
}

export async function proxy(req: NextRequest) {
  if (await isAuthenticated(req)) return NextResponse.next();

  const loginUrl = new URL("/auth", req.url);
  loginUrl.searchParams.set(
    "redirect",
    `${req.nextUrl.pathname}${req.nextUrl.search}`
  );
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/home/:path*",
    "/recipes/:path*",
    "/bookmarkslist/:path*",
    "/chatapp/:path*",
    "/profile/:path*",
    "/authusers/:path*",
    "/notes/:path*",
  ],
};
