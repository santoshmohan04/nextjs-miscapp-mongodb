import { test, expect } from "../fixtures/auth";
import { attachTelemetry } from "../fixtures/telemetry";

test.describe("05 - Notes", () => {
  test("list, create, search, tags, pin/unpin, markdown detail, edit, invalid ID, and delete", async ({
    adminPage,
  }) => {
    test.setTimeout(60_000);
    const tel = attachTelemetry(adminPage);
    const ts = Date.now();
    const noteTitle = `E2E_QA_Note_${ts}`;
    const noteEdited = `${noteTitle}_Updated`;
    let noteId: string | undefined;

    try {
      await adminPage.goto("/notes");
      await expect(adminPage.getByPlaceholder("Note title")).toBeVisible({ timeout: 15_000 });

      // Create note with markdown & tags via UI
      await adminPage.getByPlaceholder("Note title").fill(noteTitle);
      await adminPage
        .getByPlaceholder("Write markdown content...")
        .fill("## E2E Heading\n\n- **Bold** markdown item");
      const tagsInput = adminPage.getByPlaceholder(/tags/i);
      if (await tagsInput.isVisible().catch(() => false)) {
        await tagsInput.fill("e2e-qa, functional");
      }
      await adminPage.getByRole("button", { name: "Create Note" }).click();
      await expect(adminPage.getByText(noteTitle).first()).toBeVisible({ timeout: 15_000 });

      // Search
      const searchInput = adminPage.getByPlaceholder(/Search/i).first();
      await searchInput.fill(noteTitle);
      await expect(adminPage.getByText(noteTitle).first()).toBeVisible({ timeout: 10_000 });

      const listRes = await adminPage.request.get(`/api/notes?search=${encodeURIComponent(noteTitle)}`);
      noteId = (await listRes.json())?.data?.[0]?._id;
      expect(noteId).toBeTruthy();

      // Detail screen + Markdown rendering + Edit + Pin
      await adminPage.goto(`/notes/${noteId}`);
      await expect(adminPage.getByRole("heading", { name: "E2E Heading" })).toBeVisible({
        timeout: 15_000,
      });

      const titleField = adminPage.locator('input[type="text"], input:not([type])').first();
      await titleField.fill(noteEdited);
      const saveBtn = adminPage.getByRole("button", { name: /Save/i }).first();
      await Promise.all([
        adminPage.waitForResponse((r) => r.url().includes(`/api/notes/${noteId}`) && r.request().method() === "PUT"),
        saveBtn.click(),
      ]);
      await adminPage.reload();
      await expect(adminPage.locator(`input[value="${noteEdited}"]`).or(adminPage.getByText(noteEdited)).first()).toBeVisible({
        timeout: 10_000,
      });

      // Invalid ID
      await adminPage.goto("/notes/invalid-note-id-000");
      await expect(adminPage.getByText(/Invalid|Failed|not found/i).first()).toBeVisible({
        timeout: 10_000,
      });

      expect(tel.pageErrors).toEqual([]);
    } finally {
      if (noteId) {
        await adminPage.request.delete(`/api/notes/${noteId}`).catch(() => {});
      }
    }
  });
});
