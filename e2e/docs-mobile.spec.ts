import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { clipboardAccess } from "./clipboard.js";

test.use({
  viewport: { width: 320, height: 844 },
  // Firefox has no mobile viewport emulation (`isMobile`); there the routes are audited at the
  // same CSS widths as a narrow desktop window, and taps still go through touch.
  isMobile: async ({ browserName }, use) => use(browserName !== "firefox"),
  hasTouch: true,
  permissions: clipboardAccess,
});

/** Collects uncaught errors from every page the context opens from here on. */
function collectErrors(context: BrowserContext) {
  const errors: string[] = [];
  // Navigating an audit page cancels what its document still had in flight (a lazy chunk, React
  // Router's route discovery), and Firefox and WebKit report each cancelled request as an error
  // of the document being left. Errors from a document the audit is already leaving are dropped;
  // the next document's own errors count from the moment it commits.
  const leaving = new Set<Page>();
  context.on("page", (opened) => {
    opened.on("framenavigated", (frame) => {
      if (frame === opened.mainFrame()) leaving.delete(opened);
    });
    opened.on("pageerror", (error) => {
      if (!leaving.has(opened)) errors.push(`${opened.url()}: ${error.message}`);
    });
  });
  return { errors, leaving };
}

// One test per width: the catalog keeps growing, and a single pass over all three widths came to
// need its whole time budget.
for (const width of [320, 390, 768]) {
  test(`mobile docs: every route fits ${width}px`, async ({ context, page, baseURL }) => {
    test.setTimeout(300_000);
    const { errors, leaving } = collectErrors(context);

    await page.goto("/components");
    const routes = await page
      .locator('a[href^="/"]')
      .evaluateAll((links) =>
        [
          ...new Set(links.map((link) => new URL((link as HTMLAnchorElement).href).pathname)),
        ].sort(),
      );
    expect(routes, "The audit must discover component routes").toContain("/components/connect");

    const failures: unknown[] = [];
    const pending = [...routes];
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        const audit = await context.newPage();
        await audit.setViewportSize({ width, height: 844 });
        for (let route = pending.pop(); route; route = pending.pop()) {
          leaving.add(audit);
          const response = await audit.goto(`${baseURL}${route}`);
          expect(response?.ok(), `${route}: HTTP ${response?.status()}`).toBe(true);
          await audit.waitForLoadState("networkidle");
          const documentWidth = await audit.evaluate(() => document.documentElement.scrollWidth);
          // Mobile browsers can expand innerWidth to fit overflowing content.
          if (documentWidth > width) failures.push({ route, documentWidth });
          const clipped = await audit
            .getByRole("button", { name: "Copy code", exact: true })
            .evaluateAll((buttons) =>
              buttons.some((button) => {
                const bounds = button.getBoundingClientRect();
                const caption = button.closest("figcaption")?.getBoundingClientRect();
                return caption && (bounds.left < caption.left || bounds.right > caption.right);
              }),
            );
          if (clipped) failures.push({ route, clippedCopyButton: true });
        }
        await audit.close();
      }),
    );
    expect(
      failures,
      "Docs must fit the configured viewport, with local scrolling for wide content",
    ).toEqual([]);
    expect(errors, "Mobile docs logged browser errors").toEqual([]);
  });
}

test("mobile docs: touch navigation, search, and copy feedback", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
  await page.goto("/components");
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Open documentation navigation" }).tap();
  await page.getByRole("dialog").getByRole("link", { name: "Connect", exact: true }).tap();
  await page.waitForURL("**/components/connect");
  await expect(page.getByRole("dialog"), "Navigation must close after choosing a page").toHaveCount(
    0,
  );

  await page.getByRole("button", { name: "Search docs", exact: true }).tap();
  await page.getByRole("button", { name: "Close search" }).tap();
  await expect(
    page.getByRole("dialog"),
    "Search must be dismissible without a keyboard",
  ).toHaveCount(0);

  await page.setViewportSize({ width: 320, height: 450 });
  await page.getByRole("button", { name: "Search docs", exact: true }).tap();
  await page.getByRole("combobox", { name: "Search docs" }).fill("Calendar");
  const bounds = await page.getByRole("listbox", { name: "Search results" }).boundingBox();
  expect(
    bounds && bounds.x >= 0 && bounds.x + bounds.width <= 320 && bounds.y + bounds.height <= 450,
    "Search results must fit a short phone viewport",
  ).toBe(true);
  await page.getByRole("option", { name: /^Calendar(?: |$)/ }).tap();
  await page.waitForURL("**/components/calendar");

  await page.setViewportSize({ width: 320, height: 844 });
  await page.getByRole("button", { name: "Copy code", exact: true }).first().tap();
  const toast = page.getByText("Copied to clipboard", { exact: true });
  await toast.waitFor();
  const toastBounds = await toast.boundingBox();
  expect(
    toastBounds && toastBounds.x >= 0 && toastBounds.x + toastBounds.width <= 320,
    "Copy feedback must fit the phone viewport",
  ).toBe(true);
  expect(errors, "Mobile docs logged browser errors").toEqual([]);
});

test("mobile docs: the drawing stays in view while its parts are tapped, then scrolls away", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/components/table");
  await page.waitForLoadState("networkidle");
  const anatomy = page.getByRole("region", { name: "Anatomy", exact: true });
  const drawing = anatomy.getByRole("img", { name: /drawn as stacked sheets/ });
  const parts = anatomy.getByRole("listitem").getByRole("button");
  const top = (element: Element) => element.getBoundingClientRect().top;
  const bottom = (element: Element) => element.getBoundingClientRect().bottom;

  const last = parts.last();
  await last.evaluate((element) => element.scrollIntoView({ block: "center" }));
  await last.tap();
  await expect(last).toHaveAttribute("aria-pressed", "true");
  await expect(drawing).toBeInViewport({ ratio: 1 });
  expect(await last.evaluate(top)).toBeGreaterThan(await drawing.evaluate(bottom));

  await page
    .getByRole("heading", { name: "Step by step" })
    .evaluate((element) => element.scrollIntoView({ block: "start" }));
  await expect(drawing).not.toBeInViewport();
});
