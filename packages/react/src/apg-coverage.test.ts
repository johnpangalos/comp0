import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const chartReason = "the APG has no chart pattern";

/** Families that follow no APG pattern, and why. */
const noPattern: Record<string, string> = {
  "area-chart": chartReason,
  autocomplete:
    "a search box over a list that is always visible, so nothing opens as in a combobox",
  avatar: "an image",
  "bar-chart": chartReason,
  "boxplot-chart": chartReason,
  "busy-region": "aria-busy on any content",
  "candlestick-chart": chartReason,
  "character-count": "a native output",
  chart: chartReason,
  "code-editor": "a native textarea",
  "color-field": "a native color input",
  "column-chart": chartReason,
  connect: "a graph editor; its parts are native buttons and selects",
  "date-field": "native date and time inputs",
  "description-list": "native dl, dt and dd elements encode term and value associations",
  "drop-zone": "a file drop target",
  "dumbbell-chart": chartReason,
  field: "labels and errors for native inputs",
  "file-trigger": "a native file input",
  "heatmap-chart": chartReason,
  "histogram-chart": chartReason,
  "input-group": "a visual wrapper around a native input and its adornments",
  inventory: "a spatial card board",
  "keybinding-hint": "text",
  "line-chart": chartReason,
  "lollipop-chart": chartReason,
  "map-chart": chartReason,
  "mention-field": "a textarea, which cannot have the combobox role",
  message: "a native article",
  messages: "a log",
  "messages-viewport": "a scrolling region; its one control is a native button",
  "open-to-close-chart": chartReason,
  output: "a native output",
  "pie-chart": chartReason,
  "pin-input": "a group of text inputs",
  presence: "a native list and a status",
  preview: "a link whose hover card repeats what it leads to",
  "progress-bar": "the APG covers meter but not progressbar",
  run: "a native ordered list and a status",
  "sankey-chart": chartReason,
  "scatter-chart": chartReason,
  separator: "static, unlike a window splitter",
  "stacked-bar-chart": chartReason,
  "stacked-column-chart": chartReason,
  status: "a status; the APG covers only alert",
  steps: "an ordered list of buttons",
  "tag-picker": "an Autocomplete and a TagGroup",
  "text-area": "a native textarea",
  "text-field": "a native text input",
  timeline: "a native ordered list",
  "visually-hidden": "text",
};

const source = import.meta.dirname;
const families = readdirSync(source, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== "internal")
  .map((entry) => entry.name);

describe("APG coverage", () => {
  it.each(families)("%s has an APG suite or a reason not to", (family) => {
    const files = readdirSync(resolve(source, family));
    const tested = files.includes(`${family}.apg.browser.test.tsx`);

    expect(tested || family in noPattern, "add a suite, or a reason to noPattern").toBe(true);
    expect(tested && family in noPattern, "remove the stale reason from noPattern").toBe(false);
  });

  it("gives reasons only for families that exist", () => {
    expect(Object.keys(noPattern).filter((family) => !families.includes(family))).toEqual([]);
  });
});
