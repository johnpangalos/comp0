import { expect, test } from "@playwright/test";
import { visitExample } from "./wcag.js";

test("docs runtime: server highlighting, hydration, lazy Select example, and selection", async ({
  page,
}) => {
  const errors: string[] = [];
  const requestedExamples = new Set<string>();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.includes("/examples/cases/") && path.endsWith(".tsx")) requestedExamples.add(path);
  });

  // Network idle can still precede hydration of the streamed example in WebKit.
  const example = await visitExample(page, "select");
  await example.getByRole("button", { name: "Size Medium", exact: true }).click();
  await page.getByRole("option", { name: "Large", exact: true }).click();
  await expect(example.getByRole("button")).toHaveText("Large");
  await page.waitForLoadState("networkidle");

  expect(
    await page.locator("code[data-highlighted]").count(),
    "Server highlighting is missing",
  ).toBeGreaterThan(0);
  const unrelated = [...requestedExamples].filter(
    (path) => !/\/select(?:\.[^/]+)?\.tsx$/.test(path),
  );
  expect(unrelated, "Select loaded unrelated examples").toEqual([]);
  expect(errors, "Docs hydration or interaction logged browser errors").toEqual([]);
});

test("docs Combobox dismisses typed results on Tab without choosing an option", async ({
  page,
}) => {
  const example = await visitExample(page, "combobox");
  const city = example.getByRole("combobox", { name: "City" });
  const results = example.getByRole("listbox", { name: "City" });
  await expect(city).toHaveAttribute("aria-expanded", "false");
  await city.press("L");
  await city.press("ArrowDown");
  await expect(results.getByRole("option", { name: "Lisbon" })).toBeVisible();
  await expect(city).toBeFocused();
  await city.press("Tab");
  await expect(city).not.toBeFocused();
  await expect(city).toHaveAttribute("aria-expanded", "false");
  await expect(results).toBeHidden();
  await expect(city).toHaveValue("L");
});

test("docs search: the palette opens with its results listed and closes back to its button", async ({
  page,
}) => {
  // The palette is a modal Dialog holding a Combobox whose popover is open from the first render.
  // WebKit's showModal() once hid that popover without telling the surface, leaving no results.
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/components/select");
  await page.waitForLoadState("networkidle");

  const opener = page.getByRole("button", { name: "Search docs", exact: true });
  await opener.click();
  const results = page.getByRole("listbox", { name: "Search results" });
  await expect(results).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Search docs" })).toBeFocused();
  await page.getByRole("combobox", { name: "Search docs" }).fill("Calendar");
  await expect(results.getByRole("option", { name: /^Calendar/ }).first()).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Search documentation" })).toBeHidden();
  await expect(opener).toBeFocused();
  expect(errors, "Docs search logged page errors").toEqual([]);
});

test("docs outline marks the section in view as the current location", async ({ page }) => {
  await page.goto("/components/button#keyboard");
  await page.waitForLoadState("networkidle");

  const outline = page.getByRole("navigation", { name: "On this Button page" });
  const current = outline.locator('[aria-current="location"]');
  await expect(current).toHaveAttribute("href", "#keyboard");

  await page.evaluate(() => document.getElementById("api")?.scrollIntoView());
  await expect(current).toHaveAttribute("href", "#api");
});

test("docs outline marks a short last section current at the bottom of the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1800 });
  await page.goto("/components/alert");
  await page.waitForLoadState("networkidle");

  const outline = page.getByRole("navigation", { name: "On this Alert page" });
  await page.evaluate(() =>
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }),
  );
  await expect(outline.locator('[aria-current="location"]')).toHaveAttribute("href", "#api");
});

test("docs outline follows a fragment link on a short viewport", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 390 });
  await page.goto("/components/button#anatomy");
  await page.waitForLoadState("networkidle");

  const outline = page.getByRole("navigation", { name: "On this Button page" });
  await expect(outline.locator('[aria-current="location"]')).toHaveAttribute("href", "#anatomy");
});

test.describe("docs outline links scroll to their section", () => {
  for (const activation of ["click", "Enter"] as const) {
    test(`${activation} on a second outline link, then Back`, async ({ page }) => {
      await page.setViewportSize({ width: 1600, height: 1800 });
      await page.goto("/components/button#keyboard");
      await page.waitForLoadState("networkidle");

      const outline = page.getByRole("navigation", { name: "On this Button page" });
      const top = (id: string) =>
        page.evaluate((target) => document.getElementById(target)!.getBoundingClientRect().top, id);
      // A scroll the router cancels can start before it stops, so the heading must stay put.
      async function expectHeadingAtTop(id: string) {
        await expect.poll(() => top(id)).toBeLessThan(400);
        await page.waitForTimeout(600);
        expect(await top(id)).toBeLessThan(400);
      }
      async function activate(name: string) {
        const link = outline.getByRole("link", { name, exact: true });
        if (activation === "click") {
          await link.click();
        } else {
          await link.focus();
          await page.keyboard.press("Enter");
        }
      }

      await activate("Step by step");
      await expectHeadingAtTop("build");
      await activate("Keyboard");
      await expect(page).toHaveURL(/#keyboard$/);
      await expectHeadingAtTop("keyboard");

      await page.goBack();
      await expect(page).toHaveURL(/#build$/);
      await expectHeadingAtTop("build");
    });
  }

  test("honours reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1600, height: 1800 });
    await page.goto("/components/button#keyboard");
    await page.waitForLoadState("networkidle");

    const outline = page.getByRole("navigation", { name: "On this Button page" });
    await outline.getByRole("link", { name: "Step by step", exact: true }).click();
    await outline.getByRole("link", { name: "Keyboard", exact: true }).click();
    await expect
      .poll(() =>
        page.evaluate(() => document.getElementById("keyboard")!.getBoundingClientRect().top),
      )
      .toBeLessThan(400);
  });
});

test("keyboard focus is outlined on every stop from the header into the page", async ({ page }) => {
  for (const route of ["/", "/components/select"]) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    // Start inside the drawing on the component page: the side navigation is over 100 links long.
    const start = page.getByRole("slider", { name: "Distance between the parts" });
    const missing: string[] = [];
    const check = async () => {
      const stop = await page.evaluate(async () => {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const element = document.activeElement ?? document.body;
        const { outlineStyle, outlineWidth } = getComputedStyle(element);
        return {
          name: `${element.tagName} ${element.textContent?.trim().slice(0, 40)}`,
          outlined: outlineStyle !== "none" && Number.parseFloat(outlineWidth) >= 2,
        };
      });
      if (!stop.outlined) missing.push(`${route}: ${stop.name}`);
    };
    for (let stop = 0; stop < 6; stop++) {
      await page.keyboard.press("Tab");
      await check();
    }
    await start.focus();
    await check();
    for (let stop = 0; stop < 6; stop++) {
      await page.keyboard.press("Tab");
      await check();
    }
    expect(missing).toEqual([]);
  }
});

test("the take-apart drawing starts fresh on the next page and follows its example", async ({
  page,
}) => {
  // Steps has no example beside its drawing, so this also covers wiring one up on arrival.
  await visitExample(page, "steps");
  const distance = page.getByRole("slider", { name: "Distance between the parts" });
  const anatomy = page.getByRole("region", { name: "Anatomy", exact: true });
  await distance.press("Home");
  await expect(distance).toHaveValue("0");
  const part = anatomy.getByRole("button", { name: /StepsItem/ }).first();
  await part.click();
  await expect(part).toHaveAttribute("aria-pressed", "true");

  await page
    .getByRole("navigation", { name: "Lesson navigation" })
    .getByRole("link", { name: /^Next/ })
    .click();
  await page.waitForURL("**/components/select");
  await expect(distance).toHaveValue("100");
  await expect(anatomy.locator('[aria-pressed="true"]')).toHaveCount(0);

  await distance.press("Home");
  await expect(distance).toHaveValue("0");
  await anatomy.getByRole("button", { name: "Size Medium", exact: true }).click();
  await expect(distance).toHaveValue("100");
});

test("tabbing back through the parts never leaves focus behind the pinned drawing", async ({
  page,
}) => {
  // A narrow desktop window stacks the drawing over the list. This is not in docs-mobile.spec.ts
  // because Tab does not move between buttons in WebKit's emulated phone.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/components/table");
  await page.waitForLoadState("networkidle");
  const anatomy = page.getByRole("region", { name: "Anatomy", exact: true });
  const slider = anatomy.getByRole("slider", { name: "Distance between the parts" });
  const parts = anatomy.getByRole("listitem").getByRole("button");
  await parts.last().focus();
  for (let index = (await parts.count()) - 2; index >= 0; index--) {
    await page.keyboard.press("Shift+Tab");
    const part = parts.nth(index);
    await expect(part).toBeFocused();
    await expect
      .poll(async () => {
        const top = await part.evaluate((element) => element.getBoundingClientRect().top);
        return top - (await slider.evaluate((element) => element.getBoundingClientRect().bottom));
      })
      .toBeGreaterThanOrEqual(0);
  }
});
