import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  requireRole: vi.fn(),
  connectDB: vi.fn(),
  countDocuments: vi.fn(),
  find: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  getSessionUser: mocks.getSessionUser,
  requireRole: mocks.requireRole,
}));
vi.mock("@/lib/mongodb", () => ({ connectDB: mocks.connectDB }));
vi.mock("@/models/User", () => ({
  default: {
    countDocuments: mocks.countDocuments,
    find: mocks.find,
  },
}));

import { GET } from "@/app/api/authusers/route";

describe("authusers API role enforcement", () => {
  beforeEach(() => {
    mocks.getSessionUser.mockReset();
    mocks.requireRole.mockReset();
    mocks.countDocuments.mockResolvedValue(0);
    mocks.find.mockReturnValue({
      sort: () => ({
        skip: () => ({
          limit: () => ({
            select: async () => [],
          }),
        }),
      }),
    });
  });

  it("rejects unauthenticated requests with 401", async () => {
    mocks.getSessionUser.mockResolvedValueOnce(null);
    const res = await GET(new Request("http://local/api/authusers"));
    expect(res.status).toBe(401);
  });

  it("rejects non-admin users with 403", async () => {
    mocks.getSessionUser.mockResolvedValueOnce({ _id: "u1", role: "user" });
    mocks.requireRole.mockReturnValueOnce(false);
    const res = await GET(new Request("http://local/api/authusers"));
    expect(res.status).toBe(403);
  });

  it("allows admin users to list users", async () => {
    mocks.getSessionUser.mockResolvedValueOnce({ _id: "admin-1", role: "admin" });
    mocks.requireRole.mockReturnValueOnce(true);
    const res = await GET(new Request("http://local/api/authusers?page=1&limit=10"));
    expect(res.status).toBe(200);
  });
});
