import type { Page } from "@playwright/test";
import { nvdaTest as test } from "@guidepup/playwright";
import { visitExample } from "../e2e/wcag.js";

// Temporary: records what NVDA says.
test.use({ nvdaStartOptions: { capture: true } });

type Reader = { capture(action: () => Promise<unknown>): Promise<{ spokenPhrase: string }> };

async function listen(page: Page, nvda: Reader, label: string, action: () => Promise<unknown>) {
  const { spokenPhrase } = await nvda.capture(async () => {
    await action();
    await page.waitForTimeout(2500);
  });
  console.log(`PROBE ${label} => ${JSON.stringify(spokenPhrase)}`);
}

test("probe toast order", async ({ page, nvda }) => {
  const region = await visitExample(page, "toast");
  await nvda.navigateToWebContent();
  for (const name of ["Go offline", "Go offline", "Save", "Go offline", "Upload"]) {
    await region.getByRole("button", { name }).focus();
    await page.waitForTimeout(1500);
    await listen(page, nvda, `toast ${name}`, () => page.keyboard.press("Enter"));
  }
  await listen(page, nvda, "toast dismiss the last alert", () =>
    page.locator("[role=alert]").last().getByRole("button").click(),
  );
});

test("probe number", async ({ page, nvda }) => {
  const region = await visitExample(page, "number-field");
  await nvda.navigateToWebContent();
  const input = region.getByRole("spinbutton");
  await listen(page, nvda, "number focus", () => input.focus());
  for (const key of ["ArrowUp", "ArrowUp"]) {
    await listen(page, nvda, `number playwright ${key}`, () => page.keyboard.press(key));
    console.log(`PROBE number value ${await input.inputValue()}`);
  }
  for (const key of ["ArrowUp", "ArrowDown"]) {
    const before = (await nvda.spokenPhraseLog()).length;
    await nvda.press(key);
    console.log(`PROBE number real key ${key} => ${JSON.stringify((await nvda.spokenPhraseLog()).slice(before))} value ${await input.inputValue()}`);
  }
});

for (let run = 1; run <= 8; run++) {
  test(`probe slider ${run}`, async ({ page, nvda }) => {
    const region = await visitExample(page, "slider");
    await nvda.navigateToWebContent();
    const input = region.getByRole("slider");
    await region.evaluate((element) => {
      element.setAttribute("tabindex", "-1");
      (element as HTMLElement).focus();
    });
    await listen(page, nvda, `slider ${run} focus, value ${await input.inputValue()}`, () => page.keyboard.press("Tab"));
    await listen(page, nvda, `slider ${run} ArrowRight`, () => page.keyboard.press("ArrowRight"));
  });
}
