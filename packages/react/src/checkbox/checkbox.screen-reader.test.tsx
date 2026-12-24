import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Description } from "../field/Description.js";
import { FieldError } from "../field/FieldError.js";
import { Checkbox, CheckboxGroup } from "./index.js";

const topics = (invalid: boolean) => (
  <CheckboxGroup name="topics" required invalid={invalid}>
    <legend>Topics (choose at least one)</legend>
    <Description>We write monthly.</Description>
    <Checkbox value="news">
      <span aria-hidden="true">✓</span>Product news
    </Checkbox>
    <Checkbox value="events" disabled>
      Events
    </Checkbox>
    <FieldError>Choose at least one topic.</FieldError>
  </CheckboxGroup>
);

async function start(ui: React.ReactElement) {
  const view = setup(ui);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function readOn(steps: number) {
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("checkbox for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says each checkbox's label and state, a mixed one included", async () => {
    await start(
      <>
        <Checkbox defaultChecked name="product-updates">
          Send me product updates
        </Checkbox>
        <Checkbox indeterminate>All topics</Checkbox>
      </>,
    );
    const spoken = await readOn(5);
    expect(spoken).toContain("checkbox, Send me product updates, checked");
    expect(spoken).toContain("checkbox, All topics, partially checked");
  });

  it("changes only the checkbox when it is checked", async () => {
    const submit = vi.fn((event: Event) => event.preventDefault());
    document.addEventListener("submit", submit);
    const { user, getByRole } = await start(
      <form>
        <Checkbox>Send me product updates</Checkbox>
        <button type="submit">Save</button>
      </form>,
    );
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("checkbox, Send me product updates, not checked");
    await user.keyboard(" ");
    const box = getByRole("checkbox") as HTMLInputElement;
    expect(box.checked).toBe(true);
    expect(document.activeElement).toBe(box);
    expect(submit).not.toHaveBeenCalled();
    document.removeEventListener("submit", submit);
  });

  it("says the group's label and description, and no error before there is one", async () => {
    await start(topics(false));
    const spoken = await readOn(10);
    expect(spoken).toContain("group, Topics (choose at least one), We write monthly.");
    expect(spoken).toContain("checkbox, Product news, not checked");
    expect(spoken).toContain("checkbox, Events, not checked, disabled");
    expect(spoken.join()).not.toContain("Choose at least one topic.");
  });

  it("says the group's error and that each of its checkboxes is invalid", async () => {
    const { user } = await start(topics(true));
    const spoken = await readOn(10);
    expect(spoken).toContain(
      "group, Topics (choose at least one), We write monthly. Choose at least one topic.",
    );
    await act(() => virtual.clearSpokenPhraseLog());
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("checkbox, Product news, not checked, invalid");
  });
});
