import { nvdaTest as test } from "@guidepup/playwright";
import { visitExample } from "../e2e/wcag.js";

// Temporary: records what NVDA says for each way of making a live region.
test.use({ nvdaStartOptions: { capture: true } });

const cases: Record<string, string> = {
  "status that was there, text added":
    `const e=document.createElement('div');e.setAttribute('role','status');host.append(e);await wait(1500);mark();e.textContent='Probe one'`,
  "status that was there and display none while empty":
    `const e=document.createElement('div');e.setAttribute('role','status');e.style.display='none';host.append(e);await wait(1500);mark();e.style.display='';e.textContent='Probe two'`,
  "status added with its text":
    `await wait(1500);mark();const e=document.createElement('div');e.setAttribute('role','status');e.textContent='Probe three';host.append(e)`,
  "alert added with its text":
    `await wait(1500);mark();const e=document.createElement('div');e.setAttribute('role','alert');e.textContent='Probe four';host.append(e)`,
  "status added empty, text 100 ms later":
    `await wait(1500);mark();const e=document.createElement('div');e.setAttribute('role','status');host.append(e);await wait(100);e.textContent='Probe five'`,
  "status added with its text into a polite region that was there":
    `const p=document.createElement('div');p.setAttribute('aria-live','polite');host.append(p);await wait(1500);mark();const e=document.createElement('div');e.setAttribute('role','status');e.textContent='Probe six';p.append(e)`,
  "status in a manual popover shown with its text":
    `await wait(1500);mark();const p=document.createElement('div');p.popover='manual';const e=document.createElement('div');e.setAttribute('role','status');e.textContent='Probe seven';p.append(e);host.append(p);p.showPopover()`,
  "screen-reader-only status whose class goes when it fills":
    `const e=document.createElement('div');e.setAttribute('role','status');e.className='empty:sr-only';host.append(e);await wait(1500);mark();e.textContent='Probe eight'`,
};

for (const [name, body] of Object.entries(cases)) {
  test(`probe: ${name}`, async ({ page, nvda }) => {
    await visitExample(page, "toast");
    await nvda.navigateToWebContent();
    await page.evaluate(`(async()=>{const wait=(ms)=>new Promise(r=>setTimeout(r,ms));const mark=()=>{};
      const host=document.querySelector('main')??document.body;${body}})()`);
    await page.waitForTimeout(4000);
    console.log(`PROBE ${name} => ${JSON.stringify((await nvda.spokenPhraseLog()).slice(-6))}`);
  });
}

const pages: Array<[string, string, string, string[]]> = [
  ["toast", "button", "Save", ["Enter", "Enter"]],
  ["toast", "button", "Go offline", ["Enter"]],
  ["toast", "button", "Upload", ["Enter"]],
  ["autocomplete", "searchbox", "Destination", ["z"]],
  ["combobox", "combobox", "", ["z", "q"]],
  ["grid-list", "row", "report", ["ArrowDown", "ArrowUp", "ArrowDown", "Space"]],
  ["menubar", "menuitem", "File", ["ArrowRight", "Enter", "Escape"]],
  ["character-count", "textbox", "", ["a", "b"]],
];

for (const [slug, role, name, keys] of pages) {
  test(`probe page: ${slug} ${name}`, async ({ page, nvda }) => {
    const region = await visitExample(page, slug);
    await nvda.navigateToWebContent();
    const target = region.getByRole(role as "button", name ? { name: new RegExp(name) } : {});
    await target.first().focus();
    await page.waitForTimeout(2500);
    console.log(`PROBE ${slug} ${name} focus => ${JSON.stringify((await nvda.spokenPhraseLog()).slice(-3))}`);
    for (const key of keys) {
      const before = (await nvda.spokenPhraseLog()).length;
      await page.keyboard.press(key);
      await page.waitForTimeout(3500);
      const statuses = await page.locator('[role=status],[role=alert]').allTextContents();
      console.log(`PROBE ${slug} ${name} ${key} => ${JSON.stringify((await nvda.spokenPhraseLog()).slice(before))} page: ${JSON.stringify(statuses)}`);
    }
  });
}
