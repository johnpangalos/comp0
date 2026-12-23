import { expect, type Locator, type Page } from "@playwright/test";
import type { NVDAPlaywright } from "@guidepup/playwright";
import { visitExample } from "../e2e/wcag.js";
import { heard, type Phrases, type Term } from "./spoken.js";

// Component scenarios for the NVDA spec. Keys go to the page through Playwright; the reader's
// announcement is captured and checked for the role, the accessible name and the state, in the
// reader's wording (`Phrases`), so another reader can reuse them.

type ScenarioContext = {
  page: Page;
  /** The page's Live example region, already past "Loading example…". */
  region: Locator;
  reader: NVDAPlaywright;
  phrases: Phrases;
};

type Scenario = {
  slug: string;
  run: (context: ScenarioContext) => Promise<void>;
};

/**
 * Opens the scenario's docs page, brings the browser window to the front so the reader reads
 * it, and runs the scenario.
 */
export async function runScenario(scenario: Scenario, context: Omit<ScenarioContext, "region">) {
  const region = await visitExample(context.page, scenario.slug);
  await context.reader.navigateToWebContent();
  await scenario.run({ ...context, region });
}

/** Runs an action and returns what the reader said because of it. */
async function say(context: ScenarioContext, action: () => Promise<unknown>) {
  const before = (await context.reader.spokenPhraseLog()).length;
  const { spokenPhrase } = await context.reader.capture(action);
  const utterances = (await context.reader.spokenPhraseLog()).slice(before);
  if (utterances.at(-1) !== spokenPhrase) utterances.push(spokenPhrase);
  return utterances;
}

/** Presses `key` and returns what the reader said because of it. */
function keystroke(context: ScenarioContext, key: string) {
  return say(context, () => context.page.keyboard.press(key));
}

/**
 * Presses `key` and checks the reader says `terms` because of it. The reader can finish the
 * previous announcement first and only then read the new one, so its log is polled.
 */
async function expectSaid(
  context: ScenarioContext,
  key: string,
  terms: readonly Term[],
  when: string,
) {
  const before = (await context.reader.spokenPhraseLog()).length;
  const captured = await keystroke(context, key);
  await confirmSaid(context, before, captured, terms, when);
}

async function confirmSaid(
  context: ScenarioContext,
  before: number,
  captured: readonly string[],
  terms: readonly Term[],
  when: string,
) {
  let utterances = [...captured];
  try {
    await expect
      .poll(
        async () => {
          utterances = [...captured, ...(await context.reader.spokenPhraseLog()).slice(before)];
          return heard(utterances, terms);
        },
        { timeout: 5_000 },
      )
      .toBe(true);
    return;
  } catch {
    // The poll's own message can't name what was spoken, which is what a failure needs.
  }
  expectHeard(utterances, terms, when);
}

/**
 * Moves focus to the start of the example, then tabs until `target` has focus, the way a
 * keyboard user enters it, and checks the reader says `terms` at that stop.
 */
async function tabTo(
  context: ScenarioContext,
  target: Locator,
  terms: readonly Term[],
  when: string,
) {
  await context.region.evaluate((element) => {
    element.setAttribute("tabindex", "-1");
    (element as HTMLElement).focus();
  });
  for (let stop = 0; stop < 10; stop++) {
    const before = (await context.reader.spokenPhraseLog()).length;
    const captured = await keystroke(context, "Tab");
    if (await target.evaluate((element) => element === document.activeElement)) {
      await confirmSaid(context, before, captured, terms, when);
      return;
    }
  }
  throw new Error(`Tab never reached ${target} from the start of the Live example`);
}

function expectHeard(utterances: readonly string[], terms: readonly Term[], when: string) {
  expect(
    heard(utterances, terms),
    `${when}: expected ${terms.map(String).join(" + ")} in one announcement; heard ${JSON.stringify(utterances)}`,
  ).toBe(true);
}

export const scenarios: Scenario[] = [
  {
    slug: "select",
    async run(context) {
      const { phrases, region } = context;
      const trigger = region.locator("button[aria-haspopup='listbox']");
      await tabTo(
        context,
        trigger,
        ["Size", phrases.popupButton, phrases.popupClosed],
        "focus on the trigger",
      );
      // Opening moves focus to the selected option, so the option is what is announced.
      await expectSaid(context, "Enter", ["Medium", phrases.option], "open");
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expectSaid(
        context,
        "Escape",
        ["Size", phrases.popupButton, phrases.popupClosed],
        "close",
      );
      await expect(trigger).toBeFocused();
    },
  },
  {
    slug: "combobox",
    async run(context) {
      const { phrases, region } = context;
      const input = region.getByRole("combobox", { name: "City" });
      await tabTo(
        context,
        input,
        ["City", phrases.comboBox, phrases.popupClosed],
        "focus on the input",
      );
      // Opening moves the reader to the first option, so the option is what is announced; NVDA
      // never speaks the input's new "expanded" state, so that is checked on the element.
      await expectSaid(context, "ArrowDown", ["Warsaw", phrases.option], "open");
      await expect(input).toHaveAttribute("aria-expanded", "true");
    },
  },
  {
    slug: "checkbox",
    async run(context) {
      const { phrases, region } = context;
      const name = "Send me product updates";
      const checkbox = region.getByRole("checkbox", { name });
      await tabTo(
        context,
        checkbox,
        [name, phrases.checkbox, phrases.checked],
        "focus on the checkbox",
      );
      await expectSaid(context, "Space", [phrases.unchecked], "toggle");
      await expect(checkbox).not.toBeChecked();
    },
  },
  {
    slug: "tabs",
    async run(context) {
      const { phrases, region } = context;
      await tabTo(
        context,
        region.getByRole("tab", { name: "Preview" }),
        ["Preview", phrases.tab, phrases.selected],
        "focus on the selected tab",
      );
      await expectSaid(context, "ArrowRight", ["Code", phrases.tab, phrases.selected], "next tab");
      await expect(region.getByRole("tab", { name: "Code" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
    },
  },
  {
    slug: "tree",
    async run(context) {
      const { phrases, region } = context;
      await tabTo(
        context,
        region.getByRole("treeitem", { name: "README.md" }), // NVDA reads the extension as "dot md".
        ["README", phrases.treeItem],
        "focus on the selected item",
      );
      await expectSaid(context, "Home", ["src", phrases.treeItem, phrases.expanded], "first item");
      const src = region.getByRole("treeitem").first();
      await expectSaid(context, "ArrowLeft", [phrases.collapsed], "collapse");
      await expect(src).toHaveAttribute("aria-expanded", "false");
      await expectSaid(context, "ArrowRight", [phrases.expanded], "expand");
      await expect(src).toHaveAttribute("aria-expanded", "true");
    },
  },
  {
    slug: "dialog",
    async run(context) {
      const { page, phrases, region } = context;
      const trigger = region.getByRole("button", { name: "Open dialog" });
      await tabTo(context, trigger, ["Open dialog", phrases.button], "focus on the trigger");
      await expectSaid(context, "Enter", [phrases.dialog], "open");
      await expect(page.getByRole("dialog", { name: "Ready to publish?" })).toBeVisible();
      await expectSaid(context, "Escape", ["Open dialog", phrases.button], "close");
      await expect(trigger).toBeFocused();
    },
  },
  {
    slug: "menu",
    async run(context) {
      const { page, phrases, region } = context;
      const trigger = region.getByRole("button", { name: "Actions" });
      await tabTo(context, trigger, ["Actions", phrases.popupButton], "focus on the trigger");
      await expectSaid(context, "Enter", [phrases.menuItem], "open");
      await expect(page.getByRole("menuitem", { name: "Rename" })).toBeFocused();
      await expectSaid(context, "Escape", ["Actions", phrases.popupButton], "close");
      await expect(trigger).toBeFocused();
    },
  },
];
