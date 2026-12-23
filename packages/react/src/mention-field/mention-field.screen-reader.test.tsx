import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Description, Label, ListBox, ListBoxOption } from "../index.js";
import { MentionField, MentionFieldInput, MentionFieldPopover } from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

async function start() {
  const view = setup(
    <form aria-label="Comment">
      <MentionField as="div">
        <Label>Message</Label>
        <MentionFieldInput name="message" />
        <Description>Type @ to mention someone.</Description>
        <MentionFieldPopover>
          <ListBox aria-label="Teammates">
            <ListBoxOption value="Aisha">Aisha</ListBoxOption>
            <ListBoxOption value="Diego">Diego</ListBoxOption>
          </ListBox>
        </MentionFieldPopover>
      </MentionField>
    </form>,
  );
  view.container.querySelector("form")!.addEventListener("submit", onSubmit);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read() {
  await act(() => virtual.clearSpokenPhraseLog());
  for (let step = 0; step < 16; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

const box =
  "textbox, Message, Type @ to mention someone., autocomplete in list, 1 control, has popup listbox";

describe("mention field for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
    onSubmit.mockClear();
  });

  it("says the field's label, description and that it suggests, with the list closed", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(box);
    const spoken = await read();
    expect(spoken).toContain("Message");
    expect(spoken.join()).not.toContain("option,");
  });

  it("reads the matching suggestions by name and position after a trigger", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("@");
    const spoken = await read();
    expect(spoken).toContain("listbox, Teammates, orientated vertically");
    expect(spoken).toContain("option, Aisha, not selected, position 1, set size 2");
    expect(spoken).toContain("option, Diego, not selected, position 2, set size 2");
  });

  it("changes no context when text is typed or a suggestion chosen", async () => {
    const { user, container } = await start();
    await user.tab();
    await user.keyboard("@di{ArrowDown}{Enter}");
    const input = container.querySelector("textarea")!;
    expect(input.value).toBe("@Diego ");
    expect(document.activeElement).toBe(input);
    expect(onSubmit).not.toHaveBeenCalled();
    expect((await read()).join()).not.toContain("option,");
    expect(await virtual.spokenPhraseLog()).toContain("@Diego");
  });
});
