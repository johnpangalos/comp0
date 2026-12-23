import { expect } from "vitest";
import { audit, focused, keys, references, scenario } from "./accessibility-harness.js";

// The first argument is the pattern slug at https://www.w3.org/WAI/ARIA/apg/patterns/.
scenario(
  "accordion",
  "accordion",
  "heading buttons switch the exposed panel",
  async ({ getByRole }) => {
    const returns = getByRole("button", { name: "Returns", expanded: false });
    expect(getByRole("heading", { name: "Returns" }).contains(returns)).toBe(true);
    await keys("{Tab}", "{ArrowDown}");
    focused(returns);
    await keys(" ");
    references(
      getByRole("button", { name: "Returns", expanded: true }),
      "aria-controls",
      getByRole("region", { name: "Returns" }),
    );
    getByRole("button", { name: "Shipping", expanded: false });
  },
);

scenario(
  "alert",
  "alert",
  "an urgent message leaves focus in place",
  async ({ getByRole, queryByRole }) => {
    expect(queryByRole("alert")).toBeNull();
    await keys("{Tab}", "{Enter}");
    expect(getByRole("alert").textContent).toContain("Payment failed");
    focused(getByRole("button", { name: "Process payment" }));
  },
);

scenario(
  "alertdialog",
  "alert-dialog",
  "the warning describes the decision and Cancel has focus",
  async ({ getByRole, getByText }) => {
    await keys("{Tab}", "{Enter}");
    const dialog = getByRole("alertdialog", { name: "Delete this draft?" });
    expect(dialog.matches(":modal")).toBe(true);
    focused(getByRole("button", { name: "Cancel" }));
    references(dialog, "aria-describedby", getByText("This action cannot be undone."));
    await audit();
    await keys("{Enter}");
    focused(getByRole("button", { name: "Delete draft" }));
  },
);

scenario(
  "breadcrumb",
  "breadcrumbs",
  "a named navigation landmark identifies the current page",
  ({ getByRole }) => {
    const nav = getByRole("navigation", { name: "Breadcrumbs" });
    expect(nav.contains(getByRole("link", { name: "Home" }))).toBe(true);
    expect(nav.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(nav.querySelector('[aria-current="page"]')?.textContent).toBe("Components");
  },
);

for (const key of ["{Enter}", " "]) {
  scenario("button", "button", `activate with ${key.trim() || "Space"}`, async ({ getByRole }) => {
    getByRole("button", { name: "Save changes" });
    await keys("{Tab}", key);
    focused(getByRole("button", { name: "Saved" }));
  });
}

scenario(
  "carousel",
  "carousel",
  "focus stops rotation until explicitly restarted",
  async ({ getByRole }) => {
    const root = getByRole("group", { name: "Featured recipes" });
    const toggle = getByRole("button", { name: "Pause carousel" });
    await keys("{Tab}");
    focused(toggle);
    await keys("{Tab}", "{Tab}", "{Enter}");
    focused(getByRole("button", { name: "Next slide" }));
    getByRole("group", { name: "2 of 3" });
    await keys("{Tab}");
    focused(getByRole("button", { name: "After example" }));
    expect(root.querySelector("[aria-live]")?.getAttribute("aria-live")).toBe("polite");
    expect(getByRole("button", { name: "Play carousel" })).toBe(toggle);
    await audit();
    await keys("{Shift>}{Tab}{Tab}{Tab}{/Shift}", " ");
    focused(getByRole("button", { name: "Pause carousel" }));
  },
);

for (const role of ["checkbox", "switch"] as const) {
  scenario(role, role, "Space changes state without changing the label", async ({ getByRole }) => {
    const name = role === "checkbox" ? "Send me product updates" : "Enable alerts";
    const control = getByRole(role, { name, checked: true });
    await keys("{Tab}", " ");
    focused(control);
    expect(getByRole(role, { name, checked: false })).toBe(control);
  });
}

scenario(
  "combobox",
  "combobox",
  "virtual focus moves while DOM focus stays on the input",
  async ({ getByRole }) => {
    const input = getByRole("combobox", { name: "City", expanded: false });
    await keys("{Tab}", "{ArrowDown}", "{ArrowDown}");
    focused(input);
    references(input, "aria-controls", getByRole("listbox"));
    references(input, "aria-activedescendant", getByRole("option", { name: "Lisbon" }));
    await audit();
    await keys("{Enter}");
    expect((input as HTMLInputElement).value).toBe("Lisbon");
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
    await keys("{ArrowDown}", "{Escape}");
    focused(getByRole("combobox", { name: "City", expanded: false }));
    expect((input as HTMLInputElement).value).toBe("Lisbon");
  },
);

scenario(
  "dialog-modal",
  "dialog",
  "focus enters the modal and returns on Escape",
  async ({ getByRole, queryByRole }) => {
    const opener = getByRole("button", { name: "Open dialog" });
    await keys("{Tab}", "{Enter}");
    expect(getByRole("dialog", { name: "Ready to publish?" }).matches(":modal")).toBe(true);
    focused(getByRole("button", { name: "Done" }));
    await audit();
    await keys("{Escape}");
    await expect.poll(() => queryByRole("dialog")).toBeNull();
    focused(opener);
  },
);

scenario(
  "disclosure",
  "disclosure",
  "native summary toggles with Space and Enter",
  async ({ getByText }) => {
    const summary = getByText("What is included?");
    const details = summary.closest("details")!;
    expect(details.open).toBe(false);
    await keys("{Tab}", " ");
    focused(summary);
    expect(details.open).toBe(true);
    await audit();
    await keys("{Enter}");
    expect(details.open).toBe(false);
  },
);

scenario(
  "feed",
  "feed",
  "Page Down and Page Up follow article order",
  async ({ getByRole, getAllByRole }) => {
    getByRole("feed", { name: "Recipe stories" });
    const articles = getAllByRole("article");
    await keys("{Tab}", "{Tab}", "{PageDown}");
    focused(articles[1]!);
    expect(articles[1]!.getAttribute("aria-posinset")).toBe("2");
    expect(articles[1]!.getAttribute("aria-setsize")).toBe("12");
    await keys("{PageUp}");
    focused(articles[0]!);
  },
);

scenario(
  "grid",
  "grid-list",
  "row navigation and selection are keyboard accessible",
  async ({ getByRole }) => {
    getByRole("grid", { name: "Files" });
    await keys("{Tab}", "{ArrowDown}", " ");
    focused(getByRole("row", { name: /photos.zip/, selected: true }));
    getByRole("row", { name: /report.pdf/, selected: false });
  },
);

scenario(
  "landmarks",
  "skip-link",
  "navigation and main have distinct boundaries",
  ({ getByRole }) => {
    const nav = getByRole("navigation", { name: "Example" });
    expect(nav.contains(getByRole("link", { name: "Home" }))).toBe(true);
    const main = getByRole("main");
    expect(nav.contains(main)).toBe(false);
    expect(main.textContent).toContain("Main content");
  },
);

scenario("link", "link", "Enter follows the link", async ({ getByRole }) => {
  getByRole("link", { name: "Read the guide" });
  await keys("{Tab}", "{Enter}");
  focused(getByRole("link", { name: "Thanks for following" }));
});

scenario(
  "listbox",
  "list-box",
  "enter on selection, navigate groups and select",
  async ({ getByRole }) => {
    getByRole("listbox", { name: "Flavor" });
    await keys("{Tab}");
    focused(getByRole("option", { name: "Mint", selected: true }));
    await keys("{ArrowDown}");
    focused(getByRole("option", { name: "Basil" }));
    await keys("{End}", " ");
    focused(getByRole("option", { name: "Plum", selected: true }));
    await keys("{Tab}");
    focused(getByRole("button", { name: "After example" }));
  },
);

scenario(
  "menubar",
  "menubar",
  "arrows visit top-level items and enter a menu",
  async ({ getByRole }) => {
    getByRole("menubar", { name: "Notes" });
    await keys("{Tab}", "{ArrowRight}");
    const edit = getByRole("menuitem", { name: "Edit" });
    focused(edit);
    await keys("{ArrowDown}");
    focused(getByRole("menuitem", { name: "Undo" }));
    await audit();
    await keys("{Escape}");
    focused(edit);
  },
);

scenario(
  "menu-button",
  "menu",
  "open, enter and leave a submenu, restore focus",
  async ({ getByRole }) => {
    const trigger = getByRole("button", { name: "Actions", expanded: false });
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    await keys("{Tab}", "{Enter}");
    focused(getByRole("menuitem", { name: "Rename" }));
    getByRole("menu", { name: "Actions" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    await keys("{End}", "{ArrowRight}");
    focused(getByRole("menuitem", { name: "Email" }));
    await audit();
    await keys("{ArrowLeft}");
    focused(getByRole("menuitem", { name: "Share to" }));
    await keys("{Escape}");
    focused(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  },
);

scenario("meter", "meter", "exposes a named reading and both bounds", ({ getByRole }) => {
  getByRole("meter", { name: "Storage used", value: { min: 0, now: 64, max: 100 } });
});

scenario("radio", "radio", "arrows wrap and move the checked state", async ({ getByRole }) => {
  getByRole("radiogroup", { name: "Shipping method" });
  await keys("{Tab}", "{ArrowRight}");
  focused(getByRole("radio", { name: "Express", checked: true }));
  await keys("{ArrowDown}");
  focused(getByRole("radio", { name: "Standard", checked: true }));
  getByRole("radio", { name: "Express", checked: false });
});

scenario("slider", "slider", "native steps and endpoints", async ({ getByRole }) => {
  const input = getByRole("slider", { name: "Volume" }) as HTMLInputElement;
  await keys("{Tab}", "{ArrowRight}");
  expect(input.valueAsNumber).toBe(41);
  await keys("{End}");
  expect(input.valueAsNumber).toBe(100);
  await keys("{Home}");
  expect(input.valueAsNumber).toBe(0);
});

scenario(
  "slider-multithumb",
  "range-slider",
  "thumb limits follow each other in fixed tab order",
  async ({ getByRole }) => {
    await keys("{Tab}", "{ArrowUp}");
    focused(getByRole("slider", { name: "Minimum price", value: { now: 21, max: 60 } }));
    await keys("{Tab}", "{Home}");
    focused(getByRole("slider", { name: "Maximum price", value: { now: 21, min: 21 } }));
    await keys("{Shift>}{Tab}{/Shift}", "{ArrowRight}");
    focused(getByRole("slider", { name: "Minimum price", value: { now: 21, max: 21 } }));
  },
);

scenario(
  "spinbutton",
  "number-field",
  "step up and clamp at the minimum",
  async ({ getByRole }) => {
    const input = getByRole("spinbutton", { name: "Tickets" }) as HTMLInputElement;
    await keys("{Tab}", "{ArrowUp}");
    expect(input.valueAsNumber).toBe(3);
    await keys("{ArrowDown}", "{ArrowDown}", "{ArrowDown}");
    expect(input.valueAsNumber).toBe(1);
  },
);

scenario("table", "comparison", "static table with row and column headers", ({ getByRole }) => {
  const table = getByRole("table", { name: "Plans compared" });
  expect(table.contains(getByRole("columnheader", { name: /Team.*Recommended/ }))).toBe(true);
  expect(table.contains(getByRole("rowheader", { name: "Projects" }))).toBe(true);
  getByRole("cell", { name: "3" });
});

scenario(
  "tabs",
  "tabs",
  "arrow selection connects each tab to its named panel",
  async ({ getByRole }) => {
    getByRole("tablist", { name: "Example view" });
    await keys("{Tab}", "{ArrowRight}");
    const code = getByRole("tab", { name: "Code", selected: true });
    focused(code);
    const panel = getByRole("tabpanel", { name: "Code" });
    references(code, "aria-controls", panel);
    references(panel, "aria-labelledby", code);
    await keys("{Tab}");
    focused(panel);
  },
);

scenario(
  "toolbar",
  "toolbar",
  "one tab stop and roving focus between controls",
  async ({ getByRole }) => {
    getByRole("toolbar", { name: "Text formatting" });
    await keys("{Tab}");
    focused(getByRole("button", { name: "Bold", pressed: true }));
    await keys("{ArrowRight}", " ");
    focused(getByRole("button", { name: "Italic", pressed: true }));
    await keys("{Tab}");
    focused(getByRole("button", { name: "After example" }));
  },
);

scenario(
  "tooltip",
  "tooltip",
  "focus reveals a description, Escape dismisses it in place",
  async ({ getByRole, queryByRole }) => {
    const trigger = getByRole("button", { name: "Hover or focus" });
    await keys("{Tab}");
    references(trigger, "aria-describedby", getByRole("tooltip", { name: "Helpful context" }));
    await audit();
    await keys("{Escape}");
    expect(queryByRole("tooltip")).toBeNull();
    focused(trigger);
  },
);

scenario(
  "treeview",
  "tree",
  "Left collapses a branch and Right enters its first child",
  async ({ getByRole }) => {
    getByRole("tree", { name: "Project files" });
    await keys("{Tab}", "{Home}", "{ArrowLeft}");
    focused(getByRole("treeitem", { name: /^src/, expanded: false }));
    await keys("{ArrowRight}", "{ArrowRight}");
    focused(getByRole("treeitem", { name: /^components/, expanded: false }));
    await keys("{ArrowLeft}");
    focused(getByRole("treeitem", { name: /^src/, expanded: true }));
  },
);

scenario(
  "treegrid",
  "tree-grid",
  "collapse the parent, reopen and enter the first cell",
  async ({ getByRole, queryByRole }) => {
    getByRole("treegrid", { name: "Project files" });
    await keys("{Tab}", "{Home}", "{ArrowLeft}");
    focused(getByRole("row", { name: /src/, expanded: false }));
    expect(queryByRole("row", { name: /components/ })).toBeNull();
    await keys("{ArrowRight}", "{ArrowRight}");
    focused(getByRole("gridcell", { name: /src/ }));
    await keys("{ArrowDown}");
    focused(getByRole("gridcell", { name: /components/ }));
  },
);

scenario(
  "windowsplitter",
  "resizer",
  "move, minimize and restore the primary pane",
  async ({ getByRole }) => {
    const handle = getByRole("separator", {
      name: "Sidebar",
      value: { min: 120, now: 180, max: 320 },
    });
    references(handle, "aria-controls", getByRole("region", { name: "Sidebar" }));
    await keys("{Tab}", "{ArrowRight}");
    focused(handle);
    const moved = Number(handle.getAttribute("aria-valuenow"));
    expect(moved).toBeGreaterThan(180);
    await keys("{Enter}");
    expect(handle.getAttribute("aria-valuenow")).toBe("120");
    await keys("{Enter}");
    expect(handle.getAttribute("aria-valuenow")).toBe(String(moved));
  },
);
