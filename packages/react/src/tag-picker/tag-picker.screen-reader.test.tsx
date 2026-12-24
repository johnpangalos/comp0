import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Button } from "../button/index.js";
import { Description } from "../field/Description.js";
import { FieldError } from "../field/FieldError.js";
import { Label } from "../field/Label.js";
import { ListBox } from "../list-box/index.js";
import { Tag, TagList } from "../tag-group/index.js";
import { TextField } from "../text-field/index.js";
import { containsText } from "../autocomplete/index.js";
import { TagPicker, TagPickerInput, TagPickerOption } from "./index.js";

async function start(invalid = false) {
  const view = setup(
    <form>
      <TagPicker name="framework" defaultValue={["React"]} filter={containsText}>
        {({ remove, value }) => (
          <>
            <TagList aria-label="Selected frameworks">
              {value.map((framework) => (
                <Tag key={framework} value={framework}>
                  <span>{framework}</span>
                  <Button aria-label={`Remove ${framework}`} onClick={() => remove(framework)}>
                    <svg aria-hidden="true" />
                  </Button>
                </Tag>
              ))}
            </TagList>
            <TextField as="div" invalid={invalid}>
              <Label>Add a framework</Label>
              <TagPickerInput autoComplete="off" />
              <Description>Pick all you use.</Description>
              <FieldError>Pick two.</FieldError>
            </TextField>
            <ListBox aria-label="Frameworks">
              {["React", "Vue", "Svelte"].map((framework) => (
                <TagPickerOption key={framework} value={framework}>
                  {framework}
                </TagPickerOption>
              ))}
            </ListBox>
          </>
        )}
      </TagPicker>
    </form>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function heard(action: () => Promise<unknown>) {
  await act(() => virtual.clearSpokenPhraseLog());
  await action();
  return virtual.spokenPhraseLog();
}

async function readOn(steps: number) {
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("tag picker for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the picked tags, the field and only the options not yet picked", async () => {
    await start();
    const spoken = await readOn(24);
    expect(spoken).toContain("grid, Selected frameworks");
    expect(spoken).toContain("button, Remove React");
    expect(spoken).toContain(
      "textbox, Add a framework, Pick all you use., autocomplete in list, 1 control",
    );
    expect(spoken).toContain("option, Vue, not selected, position 1, set size 2");
    expect(spoken.join()).not.toContain("option, React");
  });

  it("changes nothing on focus or typing, and announces what is added and removed", async () => {
    const submit = vi.fn((event: Event) => event.preventDefault());
    document.addEventListener("submit", submit);
    const { user, getByRole } = await start();
    const input = getByRole("textbox", { name: "Add a framework" });
    expect(await heard(() => user.click(input))).toEqual([
      "textbox, Add a framework, Pick all you use., autocomplete in list, 1 control",
    ]);
    await user.keyboard("sve");
    expect(submit).not.toHaveBeenCalled();
    expect(await heard(() => user.keyboard("{Enter}"))).toEqual(["polite: Added Svelte."]);
    expect(document.activeElement).toBe(input);
    expect(submit).not.toHaveBeenCalled();
    const back = await heard(() => user.keyboard("{Backspace}"));
    expect(back.join()).toContain("Svelte");
    expect(await heard(() => user.keyboard("{Delete}"))).toContain("polite: Removed Svelte.");
    document.removeEventListener("submit", submit);
  });

  it("says the field is invalid with its description and error", async () => {
    const { user, getByRole } = await start(true);
    const input = getByRole("textbox", { name: "Add a framework" });
    expect(await heard(() => user.click(input))).toEqual([
      "textbox, Add a framework, Pick all you use. Pick two., autocomplete in list, 1 control, invalid",
    ]);
  });
});
