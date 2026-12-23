import { expect, test } from "@playwright/test";
import { axeViolations } from "./axe.js";
import { visitExample } from "./wcag.js";

test("DateRangePicker explains a reversed range and clears the error after correction", async ({
  page,
}) => {
  const example = await visitExample(page, "date-range-picker");
  const end = example.getByLabel("Check-out", { exact: true });
  const error = example.getByText("Check-out must be on or after check-in.");
  await expect(error).toBeHidden();
  await end.fill("2026-07-10");
  await expect(end).toHaveAttribute("aria-invalid", "true");
  await expect(error).toBeVisible();
  await expect(end).toHaveAccessibleDescription("Check-out must be on or after check-in.");
  await end.fill("2026-07-20");
  await expect(error).toBeHidden();
  await expect(end).not.toHaveAttribute("aria-invalid", "true");
  await expect(end).toHaveAccessibleDescription("");
});

test("Composer exposes sent and generating state through a persistent status", async ({ page }) => {
  const example = await visitExample(page, "composer");
  const message = example.getByRole("textbox", { name: "Message" });
  const status = example.getByRole("status");
  await expect(status).toContainText("Press Enter to send");
  await message.fill("Hello");
  await message.press("Enter");
  await expect(status).toHaveText("Writing a reply.");
  await example.getByRole("button", { name: "Stop" }).press("Enter");
  await expect(status).toHaveText("You sent “Hello”.");
  await expect(message).toBeFocused();
});

test("Accordion swaps the exposed panels and excludes closed descendants from Tab", async ({
  page,
}) => {
  const example = await visitExample(page, "accordion");
  const shipping = example.getByRole("button", { name: "Shipping", exact: true });
  const returns = example.getByRole("button", { name: "Returns", exact: true });
  const shippingPanel = example.getByRole("region", { name: "Shipping", exact: true });
  const returnsPanel = example.getByRole("region", { name: "Returns", exact: true });
  // Native summaries in the shipped panels are real Tab stops. Their exposed role can
  // differ by engine, so locate them by text inside the named accessible panels.
  const shippingDetails = shippingPanel.getByText("Shipping details", { exact: true });
  const returnDetails = returnsPanel.getByText("Return details", { exact: true });
  await expect(shipping).toHaveAttribute("aria-expanded", "true");
  await expect(returns).toHaveAttribute("aria-expanded", "false");
  await expect(returnsPanel).toHaveCount(0);
  expect(await example.ariaSnapshot()).not.toContain('region "Returns"');
  await shipping.press("Tab");
  await expect(shippingDetails).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(returns).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(returns).toHaveAttribute("aria-expanded", "true");
  await expect(shippingPanel).toHaveCount(0);
  await expect(returnsPanel).toBeVisible();
  expect(await example.ariaSnapshot()).not.toContain('region "Shipping"');
  await page.keyboard.press("Shift+Tab");
  await expect(shipping).toBeFocused();
  await returns.press("Tab");
  await expect(returnDetails).toBeFocused();
});

test("Carousel focus latches stop until focused Play, and pointer Pause stays paused", async ({
  page,
}) => {
  // Install before hydration, so clearing an interval never mixes native and
  // mocked timer handles.
  await page.clock.install();
  const example = await visitExample(page, "carousel");
  const carousel = example.getByRole("group", { name: "Featured recipes" });
  const live = carousel.locator("[aria-live]");
  const toggle = carousel.getByRole("button").first();
  const slide = () => carousel.locator("[data-current]").textContent();
  await page.mouse.move(1, 1);
  await expect(live).toHaveAttribute("aria-live", "off");
  const initial = await slide();
  // Navigation from the element before the carousel is a real keyboard focus entry.
  await example.evaluate((element) => {
    element.tabIndex = -1;
    element.focus();
  });
  await page.keyboard.press("Tab");
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAccessibleName("Play carousel");
  await expect(live).toHaveAttribute("aria-live", "polite");
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  await expect.poll(() => carousel.evaluate((e) => e.contains(document.activeElement))).toBe(false);
  await page.clock.runFor(5300);
  expect(await slide()).toBe(initial);

  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAccessibleName("Pause carousel");
  await expect(live).toHaveAttribute("aria-live", "off");
  await page.clock.runFor(5300);
  expect(await slide()).not.toBe(initial);

  // Move focus off without another focus entry into the carousel.
  await example.evaluate((element) => element.focus());
  await toggle.hover();
  await expect(live).toHaveAttribute("aria-live", "polite");
  await page.mouse.move(1, 1);
  await expect(live).toHaveAttribute("aria-live", "off");
  await toggle.click();
  await expect(toggle).toHaveAccessibleName("Play carousel");
  await expect(carousel).toHaveAttribute("data-stopped", "");
  await page.mouse.move(1, 1);
  await expect(live).toHaveAttribute("aria-live", "polite");
  const paused = await slide();
  await page.clock.runFor(5300);
  expect(await slide()).toBe(paused);
  await expect(carousel).not.toHaveAttribute("data-rotating");
});

test("ColorPicker's name and error description follow Hex editing and recovery", async ({
  page,
}) => {
  const example = await visitExample(page, "color-picker");
  const trigger = example.getByRole("button", { name: /^Choose accent color/ });
  await expect(trigger).toHaveAccessibleName("Choose accent color: #0d9488");
  await trigger.press("Enter");
  const picker = example.getByRole("dialog", { name: "Accent color picker" });
  const hex = picker.getByRole("textbox", { name: /^Hex/ });
  const error = picker.getByText("Enter a 3- or 6-digit hex color, such as #0d9488.");
  await expect(error).toBeHidden();
  await expect(hex).toHaveAccessibleDescription("");
  await hex.fill("#112233");
  await hex.press("Enter");
  await expect(trigger).toHaveAccessibleName("Choose accent color: #112233");
  await hex.fill("not a color");
  await hex.press("Enter");
  await expect(hex).toHaveAttribute("aria-invalid", "true");
  await expect(error).toBeVisible();
  await expect(hex).toHaveAccessibleDescription(
    "Enter a 3- or 6-digit hex color, such as #0d9488.",
  );
  await expect(trigger).toHaveAccessibleName("Choose accent color: #112233");
  expect(await axeViolations(page, '[aria-label="Live example"]')).toEqual([]);
  await page.keyboard.type("#ABC");
  await hex.press("Enter");
  await expect(error).toBeHidden();
  await expect(hex).not.toHaveAttribute("aria-invalid");
  await expect(hex).toHaveAccessibleDescription("");
  await expect(trigger).toHaveAccessibleName("Choose accent color: #aabbcc");
  await hex.fill("not a color");
  await hex.press("Tab");
  await expect(hex).toHaveValue("not a color");
  await expect(hex).toHaveAttribute("aria-invalid", "true");
  await expect(error).toBeVisible();
  await expect(hex).toHaveAccessibleDescription(
    "Enter a 3- or 6-digit hex color, such as #0d9488.",
  );
  await hex.press("Escape");
  await expect(picker).toBeVisible();
  await expect(hex).toHaveValue("#aabbcc");
  await expect(hex).not.toHaveAttribute("aria-invalid");
  await expect(error).toBeHidden();
  await expect(hex).toHaveAccessibleDescription("");
  await page.keyboard.press("Escape");
  await expect(picker).toBeHidden();
  await expect(trigger).toBeFocused();
  const violations = await axeViolations(page, '[aria-label="Live example"]');
  expect(violations.filter(({ id }) => id === "label-content-name-mismatch")).toEqual([]);
});

test("Menubar visits a disabled trigger in LTR and RTL without opening it", async ({ page }) => {
  const example = await visitExample(page, "menubar");
  const bar = example.getByRole("menubar", { name: "Notes" });
  const edit = bar.getByRole("menuitem", { name: "Edit", exact: true });
  const format = bar.getByRole("menuitem", { name: "Format", exact: true });
  const view = bar.getByRole("menuitem", { name: "View", exact: true });
  await expect(format).toBeDisabled();
  await expect(bar).toMatchAriaSnapshot(`
    - menubar "Notes":
      - menuitem "File"
      - menuitem "Edit"
      - menuitem "Format" [disabled]
      - menuitem "View"
  `);
  for (const dir of ["ltr", "rtl"] as const) {
    await bar.evaluate((element, direction) => element.setAttribute("dir", direction), dir);
    const next = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    const previous = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
    await edit.press("ArrowDown");
    await expect(bar.getByRole("menuitem", { name: "Undo", exact: true })).toBeFocused();
    await page.keyboard.press(next);
    await expect(format).toBeFocused();
    await expect(edit).toHaveAttribute("aria-expanded", "false");
    for (const key of ["Enter", "Space", "ArrowDown", "ArrowUp"]) {
      await page.keyboard.press(key);
      await expect(format).toBeFocused();
      await expect(format).toHaveAttribute("aria-expanded", "false");
      await expect(bar.getByRole("menu")).toHaveCount(0);
    }
    await page.keyboard.press(next);
    await expect(view).toBeFocused();
    await page.keyboard.press(previous);
    await expect(format).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(bar.locator(":focus")).toHaveCount(0);
    await page.keyboard.press("Shift+Tab");
    await expect(format).toBeFocused();
  }
});

test("styled PasswordField exposes matching Show and Hide labels", async ({ page }) => {
  const example = await visitExample(page, "password-field");
  const scope = '[aria-label="Live example"]';
  const show = example.getByRole("button", { name: "Show password" });
  await expect(show).toHaveText("Show", { useInnerText: true });
  await show.press("Enter");
  await expect(example.getByRole("button", { name: "Hide password" })).toHaveText("Hide", {
    useInnerText: true,
  });
  const violations = await axeViolations(page, scope);
  expect(violations.filter(({ id }) => id === "label-content-name-mismatch")).toEqual([]);
});

test("editable Combobox keeps native caret keys while the results are open", async ({ page }) => {
  const example = await visitExample(page, "combobox");
  const input = example.getByRole("combobox", { name: "City" });
  await input.fill("Li");
  await input.press("ArrowDown");
  const option = example.getByRole("option", { name: "Lisbon" });
  const id = await option.getAttribute("id");
  expect(id).toBeTruthy();
  await expect(input).toHaveAttribute("aria-activedescendant", id!);
  await input.press("Home");
  await expect
    .poll(() => input.evaluate((element: HTMLInputElement) => element.selectionStart))
    .toBe(0);
  await expect(input).not.toHaveAttribute("aria-activedescendant", /.+/);
  await input.press("End");
  await expect
    .poll(() => input.evaluate((element: HTMLInputElement) => element.selectionStart))
    .toBe(2);
  await expect(input).toBeFocused();
});

test("AlertDialog describes the destructive consequence and returns focus", async ({ page }) => {
  const example = await visitExample(page, "alert-dialog");
  const opener = example.getByRole("button", { name: "Delete draft" });
  await opener.press("Enter");
  const dialog = page.getByRole("alertdialog", { name: "Delete this draft?" });
  await expect(dialog).toHaveAccessibleDescription("This action cannot be undone.");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("Tabs names the view and excludes the inactive panel after an arrow key", async ({ page }) => {
  const example = await visitExample(page, "tabs");
  const tabs = example.getByRole("tablist", { name: "Example view" });
  await tabs.getByRole("tab", { name: "Preview" }).press("ArrowRight");
  await expect(tabs.getByRole("tab", { name: "Code", selected: true })).toBeFocused();
  await expect(example.getByRole("tabpanel", { name: "Preview" })).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(example.getByRole("tabpanel", { name: "Code" })).toBeFocused();
});

test("production Menu restores one level of keyboard focus per Escape", async ({ page }) => {
  const example = await visitExample(page, "menu");
  const opener = example.getByRole("button", { name: "Actions" });
  await opener.press("Enter");
  const menu = example.getByRole("menu", { name: "Actions", exact: true });
  const share = menu.getByRole("menuitem", { name: "Share to" });
  await expect(menu.getByRole("menuitem", { name: "Rename" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(share).toBeFocused();
  await page.keyboard.press("ArrowRight");
  const submenu = example.getByRole("menu", { name: "Share to", exact: true });
  await expect(submenu.getByRole("menuitem", { name: "Email" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(submenu).toHaveCount(0);
  await expect(share).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("Table resizing leaves sort order intact and editing a sorted value moves the right row", async ({
  page,
}) => {
  const example = await visitExample(page, "table");
  const handle = example.getByRole("separator", { name: "Resize city column" });
  const city = example.getByRole("columnheader", { name: /city/i });
  const width = () => city.evaluate((header) => header.getBoundingClientRect().width);
  const initial = await width();
  await handle.hover();
  const bounds = (await handle.boundingBox())!;
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width / 2 + 40, bounds.y + bounds.height / 2, {
    steps: 4,
  });
  await page.mouse.up();
  await expect.poll(width).toBeGreaterThan(initial + 30);
  await expect(city).not.toHaveAttribute("aria-sort");
  await city.press("Shift+ArrowLeft");
  await expect.poll(width).toBeLessThan(initial + 30);
  await city.press("Enter");
  await expect(city).toHaveAttribute("aria-sort", "ascending");
  const first = example.getByRole("rowheader").first();
  await expect(first).toHaveText("Mary Jackson");
  const edit = example.getByRole("button", { name: "Edit Grace Hopper" });
  await edit.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Edit Grace Hopper" });
  await dialog.getByRole("textbox", { name: "City" }).fill("Boston");
  expect(await axeViolations(page, "dialog[open]")).toEqual([]);
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(first).toHaveText("Grace Hopper");
  await expect(edit).toBeFocused();
});
