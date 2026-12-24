import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Description } from "../field/Description.js";
import { FieldError } from "../field/FieldError.js";
import { Label } from "../field/Label.js";
import {
  Select,
  SelectOptGroup,
  SelectOption,
  SelectPopover,
  SelectTrigger,
  SelectValue,
} from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

/** Reads on from where the reader is and returns everything it said. */
async function read(steps = 30) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

async function start({ invalid = false } = {}) {
  const view = setup(
    <form>
      <Select as="div" defaultValue="medium" invalid={invalid} name="size">
        <Label>Size</Label>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <Description>Fits true</Description>
        <FieldError>Out of stock</FieldError>
        <SelectPopover>
          <SelectOptGroup label="Standard sizes">
            <div aria-hidden="true">Standard sizes</div>
            <SelectOption value="small">Small</SelectOption>
            <SelectOption value="medium">Medium</SelectOption>
          </SelectOptGroup>
          <SelectOptGroup label="Extended sizes">
            <SelectOption disabled value="large">
              Large
            </SelectOption>
          </SelectOptGroup>
        </SelectPopover>
      </Select>
    </form>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

// The virtual reader leaves a button's own text out of a name that points at itself; it reads it
// as the button's content. Chromium's name is checked in select.wcag.browser.test.tsx.
const closed = "button, Size, Fits true, 1 control, not expanded, has popup listbox";

describe("select for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the trigger's label, popup and value, and reads no closed option", async () => {
    const { user } = await start();
    const spoken = await read();
    expect(spoken).toContain(closed);
    expect(spoken).toContain("Medium");
    expect(spoken.join()).not.toMatch(/option|Small|Large/);
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
  });

  it("says the focused option with its selection and position", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "option, Medium, selected, position 2, set size 2",
    );
    await user.keyboard("{ArrowUp}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "option, Small, not selected, position 1, set size 2",
    );
    const spoken = await read();
    expect(spoken).toContain("listbox, Size, orientated vertically");
    expect(spoken).toContain("group, Standard sizes");
    expect(spoken).toContain("option, Large, not selected, disabled, position 1, set size 1");
  });

  it("returns to the trigger with the new value after a choice", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{ArrowDown}{ArrowUp}{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
    const spoken = await read();
    expect(spoken).toContain("Small");
    expect(spoken).not.toContain("Medium");
  });

  it("says an invalid field's error", async () => {
    const { user } = await start({ invalid: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "button, Size, Fits true Out of stock, 1 control, not expanded, has popup listbox",
    );
    expect(await read()).toContain("Out of stock");
  });

  it("changes no context on focus, and a letter acts only on the focused trigger", async () => {
    const { user, container } = await start();
    document.addEventListener("submit", onSubmit);
    const value = () => new FormData(container.querySelector("form")!).get("size");
    await user.keyboard("s");
    expect(value()).toBe("medium");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
    await user.keyboard("s");
    expect(value()).toBe("small");
    expect(await read()).toContain("Small");
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });
});

describe("a required select for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says why an empty submit is refused, and clears it once chosen", async () => {
    const view = setup(
      <form onSubmit={(event) => event.preventDefault()}>
        <Select required validate="native">
          <Label>Shirt size</Label>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <FieldError>Choose a shirt size</FieldError>
          <SelectPopover>
            <SelectOption value="small">Small</SelectOption>
          </SelectPopover>
        </Select>
        <button type="submit">Add to bag</button>
      </form>,
    );
    await act(() => virtual.start({ container: view.container }));
    const trigger = view.getByRole("button", { name: /^Shirt size/ });
    expect(view.queryByRole("alert")).toBeNull();
    await view.user.click(view.getByRole("button", { name: "Add to bag" }));
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-invalid")).toBe("true");
    expect(await virtual.lastSpokenPhrase()).toContain("Choose a shirt size");
    await view.user.keyboard("s");
    expect(trigger.hasAttribute("aria-invalid")).toBe(false);
    expect(view.queryByRole("alert")).toBeNull();
  });
});
