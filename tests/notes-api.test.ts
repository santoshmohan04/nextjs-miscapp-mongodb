import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  connectDB: vi.fn(),
  findOneAndUpdate: vi.fn(),
  findOneAndDelete: vi.fn(),
  create: vi.fn(),
  logActivity: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getSessionUser: mocks.getSessionUser }));
vi.mock("@/lib/mongodb", () => ({ connectDB: mocks.connectDB }));
vi.mock("@/lib/activity-log", () => ({ logActivity: mocks.logActivity }));
vi.mock("@/models/Note", () => ({ default: {
  findOneAndUpdate: mocks.findOneAndUpdate,
  findOneAndDelete: mocks.findOneAndDelete,
  create: mocks.create,
} }));

import { DELETE, PUT } from "@/app/api/notes/[id]/route";

describe("notes API ownership", () => {
  beforeEach(() => {
    mocks.getSessionUser.mockResolvedValue({ _id: "owner-1" });
    mocks.findOneAndUpdate.mockResolvedValue(null);
    mocks.findOneAndDelete.mockResolvedValue(null);
  });

  it("rejects unauthenticated updates", async () => {
    mocks.getSessionUser.mockResolvedValueOnce(null);
    const response = await PUT(new Request("http://local/api/notes/note-1", {
      method: "PUT", body: JSON.stringify({ title: "Changed" }),
    }), { params: Promise.resolve({ id: "507f1f77bcf86cd799439011" }) });
    expect(response.status).toBe(401);
  });

  it("scopes updates and deletes to the signed-in owner", async () => {
    const params = { params: Promise.resolve({ id: "507f1f77bcf86cd799439011" }) };
    const updateResponse = await PUT(new Request("http://local/api/notes/note-1", {
      method: "PUT", body: JSON.stringify({ title: "Changed" }),
    }), params);
    const deleteResponse = await DELETE(new Request("http://local/api/notes/note-1", { method: "DELETE" }), params);

    expect(updateResponse.status).toBe(404);
    expect(deleteResponse.status).toBe(404);
    expect(mocks.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: "507f1f77bcf86cd799439011", userId: "owner-1" },
      { title: "Changed" },
      { new: true }
    );
    expect(mocks.findOneAndDelete).toHaveBeenCalledWith(
      { _id: "507f1f77bcf86cd799439011", userId: "owner-1" }
    );
  });
});
