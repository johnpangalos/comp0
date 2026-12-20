import { expect, test, type Page } from "@playwright/test";
import { wcagAxeFindings } from "./wcag.js";

async function openExample(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/components/select");
  const select = page.getByRole("combobox", { name: "Delivery speed", exact: true });
  const form = page.locator("form").filter({ has: select });
  const save = form.getByRole("button", { name: "Save delivery" });
  const customizable = await select.evaluate(
    () => CSS.supports("appearance", "base-select") && "HTMLSelectedContentElement" in window,
  );
  await expect(select).toHaveAttribute("name", "delivery");
  await expect(select).toHaveValue("");
  // React can replace the streamed form during hydration. Observe the actual
  // submitting form even when the element we first located has been replaced.
  await page.evaluate(() => {
    document.addEventListener(
      "submit",
      (event) => {
        if (event.target instanceof HTMLFormElement) event.target.dataset.nativeSubmit = "true";
      },
      true,
    );
  });
  return { customizable, errors, form, save, select };
}

async function expectRequiredBlocksSubmit({
  form,
  save,
  select,
}: Awaited<ReturnType<typeof openExample>>) {
  await save.click();
  expect(await select.evaluate((element: HTMLSelectElement) => element.validity.valueMissing)).toBe(
    true,
  );
  await expect(form).not.toHaveAttribute("data-native-submit");
  await expect(form.getByRole("status")).toBeEmpty();
}

async function expectKeyboardSaveSubmits({ form, save }: Awaited<ReturnType<typeof openExample>>) {
  await expect(form).not.toHaveAttribute("data-native-submit");
  await form.page().keyboard.press("Tab");
  await expect(save).toBeFocused();
  await form.page().keyboard.press("Enter");
  await expect(form).toHaveAttribute("data-native-submit", "true");
  await expect(form.getByRole("status")).toHaveText("Saved: standard");
}

test("native select validates and saves a keyboard selection", async ({ page }) => {
  const example = await openExample(page);
  const { customizable, errors, form, select } = example;
  if (customizable) await expect(select.locator("selectedcontent")).toHaveText("Choose delivery");
  await expectRequiredBlocksSubmit(example);

  await select.focus();
  if (customizable) {
    await page.keyboard.press("Enter");
    await expect(select.and(page.locator("select:open"))).toHaveCount(1);
    expect(await wcagAxeFindings(page, form)).toEqual([]);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
  } else {
    await page.keyboard.press("ArrowDown");
  }
  await expect(select).toHaveValue("standard");
  await expectKeyboardSaveSubmits(example);
  expect(errors, "The example logged page errors").toEqual([]);
});

test("customizable select shows the chosen option in selectedcontent", async ({ page }) => {
  const { customizable, select } = await openExample(page);
  test.skip(!customizable, "This browser has no customizable select.");

  const selectedContent = select.locator("selectedcontent");
  await expect(select).toHaveCSS("appearance", "base-select");
  await expect(selectedContent).toHaveText("Choose delivery");
  await select.selectOption("express");
  await expect(selectedContent).toHaveText("Express");
});

test("select without customizable support keeps the platform picker", async ({ page }) => {
  const { customizable, select } = await openExample(page);
  test.skip(customizable, "This browser supports customizable select.");

  await expect(select).toHaveCSS("appearance", "auto");
});
