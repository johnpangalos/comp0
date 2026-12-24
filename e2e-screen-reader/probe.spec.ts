import { nvdaTest as test } from "@guidepup/playwright";
import { visitExample } from "../e2e/wcag.js";

// Temporary: records what NVDA says for each way of making a live region.
test.use({ nvdaStartOptions: { capture: true } });

const pages: Array<[string, string, string, string[]]> = [
  ["toast", "button", "Save", ["Enter", "Enter"]],
  ["toast", "button", "Go offline", ["Enter", "Enter"]],
  ["toast", "button", "Upload", ["Enter"]],
  ["number-field", "spinbutton", "", ["ArrowUp", "ArrowUp", "ArrowDown"]],
  ["password-field", "textbox", "", ["a", "Enter"]],
];

for (const [slug, role, name, keys] of pages) {
  test(`probe page: ${slug} ${name}`, async ({ page, nvda }) => {
    const region = await visitExample(page, slug);
    await nvda.navigateToWebContent();
    const target = region.getByRole(role as "button", name ? { name: new RegExp(name) } : {});
    const listen = async (action: () => Promise<unknown>) =>
      (
        await nvda.capture(async () => {
          await action();
          await page.waitForTimeout(3500);
        })
      ).spokenPhrase;
    const focus = await listen(() => target.first().focus());
    console.log(`PROBE ${slug} ${name} focus => ${JSON.stringify(focus)}`);
    for (const key of keys) {
      const said = await listen(() => page.keyboard.press(key));
      const statuses = await page.locator("[role=status],[role=alert]").allTextContents();
      console.log(`PROBE ${slug} ${name} ${key} => ${JSON.stringify(said)} page: ${JSON.stringify(statuses)}`);
    }
  });
}
