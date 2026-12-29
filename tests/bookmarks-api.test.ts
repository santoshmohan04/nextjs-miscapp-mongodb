import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  connectDB: vi.fn(),
  findOneAndUpdate: vi.fn(),
  findOneAndDelete: vi.fn(),
  logActivity: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getSessionUser: mocks.getSessionUser }));
vi.mock("@/lib/mongodb", () => ({ connectDB: mocks.connectDB }));
vi.mock("@/lib/activity-log", () => ({ logActivity: mocks.logActivity }));
vi.mock("@/models/Bookmark", () => ({
  default: {
    findOneAndUpdate: mocks.findOneAndUpdate,
    findOneAndDelete: mocks.findOneAndDelete,
  },
}));

import { DELETE, PUT } from "@/app/api/bookmarks/[id]/route";

describe("bookmarks API ownership and validation", () => {
  const validId = "507f1f77bcf86cd799439011";

  beforeEach(() => {
    mocks.getSessionUser.mockResolvedValue({ _id: "owner-1" });
    mocks.findOneAndUpdate.mockResolvedValue(null);
    mocks.findOneAndDelete.mockResolvedValue(null);
  });

  it("rejects unauthenticated updates", async () => {
    mocks.getSessionUser.mockResolvedValueOnce(null);
    const res = await PUT(
      new Request("http://local/api/bookmarks/" + validId, {
        method: "PUT",
        body: JSON.stringify({ favorite: true }),
      }),
      { params: Promise.resolve({ id: validId }) }
    );
    expect(res.status).toBe(401);
  });

  it("rejects invalid bookmark URLs", async () => {
    const res = await PUT(
      new Request("http://local/api/bookmarks/" + validId, {
        method: "PUT",
        body: JSON.stringify({ link: "javascript:alert(1)" }),
      }),
      { params: Promise.resolve({ id: validId }) }
    );
    expect(res.status).toBe(400);
  });

  it("scopes updates and deletes to the signed-in owner", async () => {
    const params = { params: Promise.resolve({ id: validId }) };
    const updateRes = await PUT(
      new Request("http://local/api/bookmarks/" + validId, {
        method: "PUT",
        body: JSON.stringify({ favorite: true }),
      }),
      params
    );
    const deleteRes = await DELETE(
      new Request("http://local/api/bookmarks/" + validId, { method: "DELETE" }),
      params
    );

    expect(updateRes.status).toBe(404);
    expect(deleteRes.status).toBe(404);
    expect(mocks.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: validId, createdBy: "owner-1" },
      { favorite: true },
      { new: true, runValidators: true }
    );
    expect(mocks.findOneAndDelete).toHaveBeenCalledWith({
      _id: validId,
      createdBy: "owner-1",
    });
  });
});
