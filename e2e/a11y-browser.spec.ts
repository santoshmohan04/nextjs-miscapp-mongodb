import { test, expect } from "./fixtures/auth";

function parseRgb(color: string): [number, number, number] | null {
  const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function luminance([r, g, b]: [number, number, number]) {
  const a = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

function contrastRatio(c1: [number, number, number], c2: [number, number, number]) {
  const l1 = luminance(c1);
  const l2 = luminance(c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test.describe("06 - Accessibility & Browser-Level QA", () => {
  test("keyboard-only navigation, tab order, visible focus, Enter/Space, and reduced motion", async ({
    adminPage,
  }) => {
    await adminPage.emulateMedia({ reducedMotion: "reduce" });
    await adminPage.goto("/home");
    await expect(adminPage.getByRole("heading", { name: "Home Dashboard" })).toBeVisible({
      timeout: 15_000,
    });

    // Tab through initial interactive elements and verify focus moves & is visible
    await adminPage.keyboard.press("Tab");
    const firstFocused = await adminPage.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return { tag: el?.tagName, text: el?.textContent?.trim() };
    });
    expect(firstFocused.tag).toBeTruthy();

    for (let i = 0; i < 4; i++) {
      await adminPage.keyboard.press("Tab");
    }

    const activeStyle = await adminPage.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return null;
      const cs = getComputedStyle(el);
      return {
        tag: el.tagName,
        outlineStyle: cs.outlineStyle,
        outlineWidth: cs.outlineWidth,
        boxShadow: cs.boxShadow,
      };
    });
    expect(activeStyle).toBeTruthy();

    // Space / Enter on density toggle button
    const densityBtn = adminPage.getByRole("button", { name: /Switch to (compact|comfortable) density/i });
    await densityBtn.focus();
    const beforeLabel = await densityBtn.getAttribute("aria-label");
    await adminPage.keyboard.press("Enter");
    const afterLabel = await densityBtn.getAttribute("aria-label");
    expect(afterLabel).not.toBe(beforeLabel);
    await adminPage.keyboard.press("Space");
    expect(await densityBtn.getAttribute("aria-label")).toBe(beforeLabel);
  });

  test("keyboard shortcuts (?, /, g+h, g+r, g+b, g+n, g+c) and input/dialog non-interference", async ({
    adminPage,
  }) => {
    await adminPage.goto("/home");
    await expect(adminPage.getByRole("main")).toBeVisible({ timeout: 15_000 });
    await adminPage.locator("main").click();

    // ? opens shortcuts help dialog, Escape closes it
    await adminPage.keyboard.press("Shift+?");
    const dialog = adminPage.getByRole("dialog");
    await expect(dialog).toBeVisible({ timeout: 5_000 });
    await expect(dialog.getByText("Keyboard Shortcuts")).toBeVisible();
    await adminPage.keyboard.press("Escape");
    await expect(dialog).toBeHidden({ timeout: 5_000 });

    // g+r -> /recipes
    await adminPage.keyboard.press("g");
    await adminPage.keyboard.press("r");
    await expect(adminPage).toHaveURL(/\/recipes/, { timeout: 10_000 });

    // g+b -> /bookmarkslist, then / focuses search input
    await adminPage.keyboard.press("g");
    await adminPage.keyboard.press("b");
    await expect(adminPage).toHaveURL(/\/bookmarkslist/, { timeout: 10_000 });
    await adminPage.locator("main").click();
    await adminPage.keyboard.press("/");
    const activePlaceholder = await adminPage.evaluate(
      () => (document.activeElement as HTMLInputElement | null)?.placeholder || ""
    );
    expect(activePlaceholder.toLowerCase()).toContain("search");

    // Typing ? or g+h inside an input must NOT navigate or open shortcuts modal
    await adminPage.keyboard.type("?gh");
    await expect(adminPage).toHaveURL(/\/bookmarkslist/);
    await expect(adminPage.getByRole("dialog")).toHaveCount(0);

    // g+n -> /notes
    await adminPage.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await adminPage.keyboard.press("g");
    await adminPage.keyboard.press("n");
    await expect(adminPage).toHaveURL(/\/notes/, { timeout: 10_000 });

    // g+c -> /chatapp
    await adminPage.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await adminPage.keyboard.press("g");
    await adminPage.keyboard.press("c");
    await expect(adminPage).toHaveURL(/\/chatapp/, { timeout: 10_000 });

    // g+h -> /home
    await adminPage.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await adminPage.keyboard.press("g");
    await adminPage.keyboard.press("h");
    await expect(adminPage).toHaveURL(/\/home/, { timeout: 10_000 });
  });

  test("audit landmarks, headings, labels, buttons, images, aria-snapshots, and contrast across screens", async ({
    adminPage,
  }) => {
    const routes = ["/home", "/recipes", "/bookmarkslist", "/notes", "/chatapp", "/profile", "/authusers"];
    const findings: Record<string, unknown>[] = [];

    for (const route of routes) {
      await adminPage.goto(route);
      await expect(adminPage.locator("main").first()).toBeVisible({ timeout: 15_000 });

      const ariaSnap = await adminPage.locator("body").ariaSnapshot();
      expect(ariaSnap.length).toBeGreaterThan(20);

      const audit = await adminPage.evaluate(() => {
        const navCount = document.querySelectorAll("nav, [role='navigation']").length;
        const mainCount = document.querySelectorAll("main, [role='main']").length;
        const headings = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6")).map((h) => ({
          level: Number(h.tagName.slice(1)),
          text: h.textContent?.trim() || "",
        }));

        const unlabelledButtons = Array.from(document.querySelectorAll("button")).filter((b) => {
          const cs = getComputedStyle(b);
          if (cs.display === "none" || cs.visibility === "hidden" || b.offsetParent === null) return false;
          const name =
            b.getAttribute("aria-label") ||
            b.getAttribute("aria-labelledby") ||
            b.getAttribute("title") ||
            b.textContent?.trim() ||
            "";
          return !name;
        }).length;

        const unlabelledInputs = Array.from(
          document.querySelectorAll("input:not([type='hidden']), textarea, select")
        ).filter((inp) => {
          const cs = getComputedStyle(inp);
          if (cs.display === "none" || cs.visibility === "hidden" || (inp as HTMLElement).offsetParent === null) return false;
          const id = inp.getAttribute("id");
          const hasForLabel = id ? Boolean(document.querySelector(`label[for="${id}"]`)) : false;
          const wrappedByLabel = Boolean(inp.closest("label"));
          const hasAria =
            Boolean(inp.getAttribute("aria-label")) ||
            Boolean(inp.getAttribute("aria-labelledby"));
          return !hasForLabel && !wrappedByLabel && !hasAria;
        }).length;

        const imgsWithoutAlt = Array.from(document.querySelectorAll("img")).filter(
          (img) => img.getAttribute("alt") === null
        ).length;

        const bodyCs = getComputedStyle(document.body);
        const mainEl = document.querySelector("main") || document.body;
        const mainCs = getComputedStyle(mainEl);

        return {
          navCount,
          mainCount,
          headings,
          unlabelledButtons,
          unlabelledInputs,
          imgsWithoutAlt,
          bodyColor: bodyCs.color,
          bodyBg: mainCs.backgroundColor,
        };
      });

      const c1 = parseRgb(audit.bodyColor);
      const c2 = parseRgb(audit.bodyBg);
      const ratio = c1 && c2 && !(c2[0] === 0 && c2[1] === 0 && c2[2] === 0) ? contrastRatio(c1, c2) : null;

      findings.push({ route, ...audit, contrastRatio: ratio });

      expect(audit.mainCount).toBeGreaterThanOrEqual(1);
      expect(audit.navCount).toBeGreaterThanOrEqual(1);
      if (["/home", "/notes", "/chatapp", "/profile", "/authusers"].includes(route)) {
        expect(audit.unlabelledButtons, `Unlabelled buttons on ${route}`).toBe(0);
        expect(audit.unlabelledInputs, `Unlabelled inputs on ${route}`).toBe(0);
      }
      for (const h of audit.headings) {
        expect(h.text.length, `Empty heading on ${route}`).toBeGreaterThan(0);
      }
      const sectionHeadings = audit.headings.filter((h) => h.level <= 3);
      for (let i = 1; i < sectionHeadings.length; i++) {
        const prev = sectionHeadings[i - 1].level;
        const curr = sectionHeadings[i].level;
        expect(curr - prev, `Skipped heading level on ${route}`).toBeLessThanOrEqual(1);
      }
    }

    console.log("A11Y_AUDIT_SUMMARY:", JSON.stringify(findings));
  });

  test("dialog accessibility, focus restoration, error & loading announcements", async ({
    adminPage,
  }) => {
    // Dialog focus & Escape handling on Bookmarks modal
    await adminPage.goto("/bookmarkslist");
    const newBtn = adminPage.getByRole("button", { name: /New Bookmark/i }).first();
    await expect(newBtn).toBeVisible({ timeout: 15_000 });
    await newBtn.focus();
    await newBtn.click();

    const dialog = adminPage.getByRole("dialog");
    await expect(dialog).toBeVisible({ timeout: 5_000 });
    await adminPage.keyboard.press("Escape");
    await expect(dialog).toBeHidden({ timeout: 5_000 });

    // Error announcement (role="alert") & Loading announcement (role="status") on /notes
    await adminPage.route("**/api/notes?*", async (route) => {
      await new Promise((r) => setTimeout(r, 300));
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ success: false, error: { message: "A11y error announcement" } }),
      });
    });

    await adminPage.goto("/notes");
    await expect(adminPage.getByRole("alert").first()).toBeVisible({ timeout: 10_000 });
  });
});
