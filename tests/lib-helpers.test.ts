// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AxiosError } from "axios";

const mocks = vi.hoisted(() => {
  process.env.JWT_SECRET = "test-secret-key-for-vitest-1234567890";
  return {
    cookiesGet: vi.fn(),
    connect: vi.fn(),
    readyState: 0,
    activityCreate: vi.fn(),
    findById: vi.fn(),
  };
});

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: mocks.cookiesGet }),
}));
vi.mock("mongoose", async (importOriginal) => {
  const actual = await importOriginal<typeof import("mongoose")>();
  return {
    ...actual,
    default: {
      ...actual.default,
      connection: { get readyState() { return mocks.readyState; } },
      connect: mocks.connect,
      Types: actual.default.Types,
    },
  };
});
vi.mock("@/models/ActivityLog", () => ({
  default: { create: mocks.activityCreate },
}));
vi.mock("@/models/User", () => ({
  default: { findById: mocks.findById },
}));

import { getErrorMessage } from "@/lib/error-message";
import { errorResponse, successResponse } from "@/lib/api-response";
import { AVAILABLE_AVATARS, getAvatar, isValidAvatarKey } from "@/lib/avatars";
import { logActivity } from "@/lib/activity-log";
import { signToken, verifyToken } from "@/lib/jwt";
import { getSessionUser, requireRole } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { getThumbnail } from "@/utils/get-thumbnail";

describe("lib helpers", () => {
  beforeEach(() => {
    mocks.cookiesGet.mockReset();
    mocks.connect.mockReset();
    mocks.readyState = 0;
    mocks.activityCreate.mockReset();
    mocks.findById.mockReset();
    process.env.JWT_SECRET = "test-secret-key-for-vitest-1234567890";
  });

  it("formats errors with getErrorMessage", () => {
    const axiosErr = new AxiosError("Request failed", "400", undefined, undefined, {
      data: { error: { message: "Custom API error" } },
      status: 400,
      statusText: "Bad Request",
      headers: {},
      config: {} as never,
    });
    expect(getErrorMessage(axiosErr, "Fallback")).toBe("Custom API error");
    expect(getErrorMessage(new Error("Boom"), "Fallback")).toBe("Boom");
    expect(getErrorMessage("unknown", "Fallback")).toBe("Fallback");
  });

  it("creates successResponse and errorResponse envelopes", async () => {
    const okRes = successResponse({ id: 1 }, { total: 1, statusCode: 201 });
    expect(okRes.status).toBe(201);
    expect(await okRes.json()).toEqual({ success: true, data: { id: 1 }, meta: { total: 1 } });

    const errRes = errorResponse("Bad", 422, "VALIDATION", { field: "email" });
    expect(errRes.status).toBe(422);
    expect(await errRes.json()).toEqual({
      success: false,
      error: { message: "Bad", code: "VALIDATION" },
    });
  });

  it("validates and resolves avatars", () => {
    expect(AVAILABLE_AVATARS.length).toBeGreaterThan(0);
    expect(getAvatar("avatar-1")?.key).toBe("avatar-1");
    expect(isValidAvatarKey("avatar-1")).toBe(true);
    expect(isValidAvatarKey("invalid")).toBe(false);
  });

  it("logs activity and handles errors gracefully", async () => {
    mocks.activityCreate.mockResolvedValueOnce({ _id: "act-1" });
    const res = await logActivity("507f1f77bcf86cd799439011", "NOTE_CREATED", "note", "507f1f77bcf86cd799439012", { title: "N" });
    expect(res).toEqual({ _id: "act-1" });

    mocks.activityCreate.mockRejectedValueOnce(new Error("DB error"));
    const failed = await logActivity("507f1f77bcf86cd799439011", "NOTE_CREATED", "note", "507f1f77bcf86cd799439012");
    expect(failed).toBeNull();
  });

  it("signs and verifies JWT tokens", async () => {
    const token = await signToken({ id: "u1", tokenVersion: 0 });
    const verified = await verifyToken(token);
    expect(verified?.payload.id).toBe("u1");
    expect(await verifyToken("invalid.token.value")).toBeNull();
  });

  it("checks requireRole and getSessionUser with tokenVersion", async () => {
    expect(requireRole({ role: "admin" }, "admin")).toBe(true);
    expect(requireRole({ role: "user" }, "admin")).toBe(false);

    mocks.cookiesGet.mockReturnValueOnce(undefined);
    expect(await getSessionUser()).toBeNull();

    const token = await signToken({ id: "u1", tokenVersion: 1 });
    mocks.cookiesGet.mockReturnValue({ value: token });
    mocks.findById.mockReturnValueOnce({
      select: async () => ({ _id: "u1", role: "user", tokenVersion: 2 }),
    });
    expect(await getSessionUser()).toBeNull();

    mocks.findById.mockReturnValueOnce({
      select: async () => ({ _id: "u1", role: "user", tokenVersion: 1 }),
    });
    const session = await getSessionUser();
    expect(session?._id).toBe("u1");
  });

  it("connects to DB in dev and test modes and skips when already connected", async () => {
    process.env.MONGODB_CONNECTION_STRING = "mongodb://localhost:27017/dev";
    process.env.E2E_TEST_DB = "0";
    await connectDB();
    expect(mocks.connect).toHaveBeenCalled();

    process.env.E2E_TEST_DB = "1";
    process.env.MONGODB_TEST_CONNECTION_STRING = "mongodb://localhost:27017/testdb";
    await connectDB();
    expect(mocks.connect).toHaveBeenCalledWith("mongodb://localhost:27017/testdb", undefined);
    delete process.env.MONGODB_TEST_CONNECTION_STRING;
    delete process.env.E2E_TEST_DB;

    mocks.readyState = 1;
    mocks.connect.mockClear();
    await connectDB();
    expect(mocks.connect).not.toHaveBeenCalled();
  });

  it("generates thumbnail URL", async () => {
    const thumb = await getThumbnail("https://example.com");
    expect(thumb).toContain("https://api.microlink.io/?url=https://example.com");
  });
});
