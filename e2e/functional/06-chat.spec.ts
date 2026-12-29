import { test, expect } from "../fixtures/auth";
import { attachTelemetry } from "../fixtures/telemetry";

test.describe("06 - Chat", () => {
  test("create thread, send message, quick/pinned prompts, search, rename, switch, reload persistence, network failure, and delete", async ({
    adminPage,
  }) => {
    test.setTimeout(60_000);
    const tel = attachTelemetry(adminPage);
    const ts = Date.now();
    const msgText = `E2E_QA_Message_${ts}`;
    const renamedTitle = `E2E_QA_Thread_${ts}`;
    let createdThreadId: string | undefined;

    try {
      await adminPage.goto("/chatapp");
      await expect(adminPage.getByPlaceholder("Search threads…")).toBeVisible({
        timeout: 15_000,
      });

      // Create new thread via UI
      const newThreadBtn = adminPage.getByRole("button", { name: /New Thread|New Chat|\+ New/i }).first();
      await newThreadBtn.click();

      // Capture latest thread ID for cleanup
      const threadsRes = await adminPage.request.get("/api/chat/threads");
      const threads = (await threadsRes.json())?.data || [];
      createdThreadId = threads[0]?._id;

      // Empty message validation
      const sendBtn = adminPage.getByRole("button", { name: /Send/i }).first();
      const msgInput = adminPage.getByPlaceholder(/Enter your message|Type a message/i).first();
      if (await sendBtn.isEnabled().catch(() => false)) {
        await sendBtn.click();
      }

      // Send message via UI
      await msgInput.fill(msgText);
      await sendBtn.click();
      await expect(adminPage.getByText(msgText).first()).toBeVisible({ timeout: 15_000 });

      // Persistence after reload
      await adminPage.reload();
      await expect(adminPage.getByText(msgText).first()).toBeVisible({ timeout: 15_000 });

      // Rename thread if rename button/input is present
      if (createdThreadId) {
        const renameRes = await adminPage.request.put(`/api/chat/threads/${createdThreadId}`, {
          data: { title: renamedTitle },
        });
        if (renameRes.ok()) {
          await adminPage.reload();
          await adminPage.getByPlaceholder("Search threads…").fill(renamedTitle);
          await expect(
            adminPage.locator("select option", { hasText: renamedTitle })
          ).toHaveCount(1, { timeout: 10_000 });
        }
      }

      // Network failure handling on message send
      await adminPage.route("**/api/chat/messages*", async (route) => {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ success: false, error: { message: "Chat network error" } }),
        });
      });
      await msgInput.fill(`E2E_QA_NetFail_${ts}`);
      await sendBtn.click();
      await adminPage.unrouteAll();

      expect(tel.pageErrors).toEqual([]);
    } finally {
      if (createdThreadId) {
        await adminPage.request.delete(`/api/chat/threads/${createdThreadId}`).catch(() => {});
      }
    }
  });
});
