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

/**
 * Presses `key` and checks the reader says `terms` for a status that appears because of it.
 * Guidepup stops listening after a second of silence, and a status can take longer than that,
 * so this keeps it listening.
 */
async function expectAnnounced(
  context: ScenarioContext,
  key: string,
  terms: readonly Term[],
  when: string,
) {
  const said = await say(context, async () => {
    await context.page.keyboard.press(key);
    await context.page.waitForTimeout(3_000);
  });
  expectHeard(said, terms, when);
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
          console.log(`PROBE heard ${when}: ${JSON.stringify(utterances)}`);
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
  {
    slug: "accordion",
    async run(context) {
      const { phrases, region } = context;
      const trigger = region.getByRole("button", { name: "Returns" });
      await tabTo(
        context,
        trigger,
        ["Returns", phrases.button, phrases.collapsed],
        "focus on a closed section",
      );
      await expectSaid(context, "Enter", [phrases.expanded], "open");
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
    },
  },
  {
    slug: "alert-dialog",
    async run(context) {
      const { phrases, region } = context;
      const trigger = region.getByRole("button", { name: "Delete draft" });
      await tabTo(context, trigger, ["Delete draft", phrases.button], "focus on the trigger");
      await expectSaid(
        context,
        "Enter",
        ["Delete this draft", phrases.dialog, "cannot be undone"],
        "open",
      );
      await expectSaid(context, "Escape", ["Delete draft", phrases.button], "close");
      await expect(trigger).toBeFocused();
    },
  },
  {
    slug: "calendar",
    async run(context) {
      const { phrases, region } = context;
      await tabTo(
        context,
        region.getByRole("button", { name: "Tuesday, July 14, 2026" }),
        ["July 14", phrases.pressed],
        "focus on the selected day",
      );
      await expectSaid(context, "ArrowRight", ["Wednesday, July 15"], "next day");
      await expectSaid(context, "Enter", [phrases.pressed], "pick a day");
    },
  },
  {
    slug: "radio",
    async run(context) {
      const { phrases, region } = context;
      await tabTo(
        context,
        region.getByRole("radio", { name: "Standard" }),
        ["Shipping method", "Standard", phrases.radio, phrases.checked],
        "focus on the group",
      );
      await expectSaid(
        context,
        "ArrowDown",
        ["Express", phrases.radio, phrases.checked],
        "next radio",
      );
      await expect(region.getByRole("radio", { name: "Express" })).toBeChecked();
    },
  },
  {
    slug: "switch",
    async run(context) {
      const { phrases, region } = context;
      const control = region.getByRole("switch", { name: "Enable alerts" });
      await tabTo(
        context,
        control,
        ["Enable alerts", phrases.switch, phrases.on],
        "focus on the switch",
      );
      await expectSaid(context, "Space", [phrases.off], "turn off");
      await expect(control).not.toBeChecked();
    },
  },
  {
    slug: "slider",
    async run(context) {
      const { phrases, region } = context;
      await tabTo(
        context,
        region.getByRole("slider", { name: "Volume" }),
        ["Volume", phrases.slider, "40"],
        "focus on the thumb",
      );
      await expectSaid(context, "ArrowRight", ["41"], "one step up");
    },
  },
  {
    slug: "number-field",
    async run(context) {
      const { phrases, region } = context;
      await tabTo(
        context,
        region.getByRole("spinbutton", { name: "Tickets" }),
        ["Tickets", phrases.spinButton, "2"],
        "focus on the field",
      );
      await expectSaid(context, "ArrowUp", ["3"], "one more");
    },
  },
  {
    slug: "toggle-button",
    async run(context) {
      const { phrases, region } = context;
      const bold = region.getByRole("button", { name: "Bold" });
      await tabTo(context, bold, ["Bold", phrases.pressed], "focus on a pressed button");
      await expectSaid(context, "Space", [phrases.notPressed], "release");
      await expect(bold).toHaveAttribute("aria-pressed", "false");
    },
  },
  {
    slug: "toolbar",
    async run(context) {
      const { phrases, region } = context;
      await tabTo(
        context,
        region.getByRole("button", { name: "Bold" }),
        ["Text formatting", phrases.toolbar],
        "focus on the toolbar",
      );
      await expectSaid(context, "ArrowRight", ["Italic", phrases.notPressed], "next button");
    },
  },
  {
    slug: "tooltip",
    async run(context) {
      await tabTo(
        context,
        context.region.getByRole("button", { name: "Hover or focus" }),
        ["Hover or focus", "Helpful context"],
        "focus on the trigger",
      );
    },
  },
  {
    slug: "grid-list",
    async run(context) {
      const { phrases, region } = context;
      await tabTo(
        context,
        region.getByRole("row", { name: /report\.pdf/ }).first(),
        ["report", phrases.row],
        "focus on the selected row",
      );
      // NVDA leaves "selected" out for a row that takes focus and says it when that changes.
      await expectSaid(context, "ArrowDown", ["photos", phrases.notSelected], "next row");
      await expectSaid(context, "Space", [phrases.selected], "select it");
    },
  },
  {
    slug: "autocomplete",
    async run(context) {
      const { region } = context;
      await tabTo(
        context,
        region.getByRole("searchbox", { name: "Destination" }),
        ["Destination"],
        "focus on the field",
      );
      await expectAnnounced(context, "z", [/\bno (matches|destinations)\b/i], "nothing matches");
    },
  },
  {
    slug: "toast",
    async run(context) {
      const { phrases, region } = context;
      await tabTo(
        context,
        region.getByRole("button", { name: "Save" }),
        ["Save", phrases.button],
        "focus on the button",
      );
      await expectAnnounced(context, "Enter", ["Saved"], "the notification");
    },
  },
  {
    slug: "menubar",
    async run(context) {
      const { page, phrases, region } = context;
      await tabTo(
        context,
        region.getByRole("menuitem", { name: "File" }),
        ["File", phrases.subMenu],
        "focus on the menubar",
      );
      await expectSaid(context, "ArrowRight", ["Edit", phrases.subMenu], "next menu");
      await expectSaid(context, "Enter", ["Undo"], "open");
      await expect(page.getByRole("menuitem", { name: "Undo" })).toBeFocused();
    },
  },
  {
    slug: "error-summary",
    async run(context) {
      const { phrases, region } = context;
      const submit = region.getByRole("button", { name: "Continue" });
      await tabTo(context, submit, ["Continue", phrases.button], "focus on the button");
      await expectSaid(context, "Enter", ["There is a problem"], "the summary takes focus");
      const input = region.getByRole("textbox", { name: "Email address" });
      await tabTo(
        context,
        input,
        ["Email address", phrases.invalid, "Enter a valid email address"],
        "focus on the invalid field",
      );
    },
  },
  {
    slug: "rating",
    async run(context) {
      const { phrases, region } = context;
      await tabTo(
        context,
        region.getByRole("radio", { name: "3 of 5 stars" }),
        ["3 of 5 stars", phrases.checked],
        "focus on the rating",
      );
      await expectSaid(context, "ArrowRight", ["4 of 5 stars", phrases.checked], "one more star");
    },
  },
  {
    slug: "date-picker",
    async run(context) {
      const { phrases, region } = context;
      const trigger = region.getByRole("button", { name: "Choose date" });
      await tabTo(context, trigger, ["Choose date", phrases.button], "focus on the trigger");
      await expectSaid(context, "Enter", ["July 14"], "open on the chosen day");
      await expectSaid(context, "Escape", ["Choose date", phrases.button], "close");
      await expect(trigger).toBeFocused();
    },
  },
];
