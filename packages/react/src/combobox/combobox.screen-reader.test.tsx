import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Description } from "../field/Description.js";
import { FieldError } from "../field/FieldError.js";
import { Label } from "../field/Label.js";
import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxOptGroup,
  ComboboxOption,
  ComboboxPopover,
  ComboboxTrigger,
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
      <Combobox as="div" name="city" required invalid={invalid}>
        <Label>City</Label>
        <ComboboxInput placeholder="Filter cities" />
        <ComboboxTrigger>
          <span aria-hidden="true">v</span>
        </ComboboxTrigger>
        <Description>Where you live</Description>
        <FieldError>Pick a city</FieldError>
        <ComboboxPopover>
          <ComboboxOptGroup label="Europe">
            <div aria-hidden="true">Europe</div>
            <ComboboxOption value="Warsaw">Warsaw</ComboboxOption>
            <ComboboxOption disabled value="Lisbon">
              Lisbon
            </ComboboxOption>
          </ComboboxOptGroup>
          <ComboboxOptGroup label="Asia">
            <ComboboxOption value="Tokyo">Tokyo</ComboboxOption>
          </ComboboxOptGroup>
        </ComboboxPopover>
      </Combobox>
    </form>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

const input = "combobox, City, Where you live, has popup listbox, not expanded";

describe("combobox for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the input's name, description, popup and required state on focus", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      `${input}, autocomplete in list, 1 control, required`,
    );
  });

  it("says the trigger's purpose and state, and reads no option while closed", async () => {
    await start();
    const spoken = await read();
    expect(spoken).toContain(
      "button, Show suggestions, Where you live, 1 control, not expanded, has popup listbox",
    );
    expect(spoken.join()).not.toMatch(/option|listbox, City/);
  });

  it("reads the open list by group, with each option's state and position", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{ArrowDown}");
    const spoken = await read();
    expect(spoken).toContain("listbox, City, orientated vertically");
    expect(spoken).toContain("group, Europe");
    expect(spoken).toContain("option, Warsaw, not selected, position 1, set size 2");
    expect(spoken).toContain("option, Lisbon, not selected, disabled, position 2, set size 2");
    expect(spoken).toContain("group, Asia");
    expect(spoken).toContain(
      "combobox, City, Where you live, has popup listbox, expanded, active descendant Warsaw, autocomplete in list, 1 control, required",
    );
  });

  it("says the chosen value and the selected option, then nothing of the closed list", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{ArrowDown}{Enter}");
    await user.tab();
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe(
      "combobox, City, Warsaw, Where you live, has popup listbox, not expanded, autocomplete in list, 1 control, required",
    );
    expect((await read()).join()).not.toContain("option");
    await user.keyboard("{ArrowDown}");
    expect(await read()).toContain("option, Warsaw, selected, position 1, set size 1");
  });

  it("says an invalid field is invalid and reads its error", async () => {
    const { user } = await start({ invalid: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "combobox, City, Where you live Pick a city, has popup listbox, not expanded, autocomplete in list, 1 control, invalid, required",
    );
    expect(await read()).toContain("Pick a city");
  });

  it("changes no context on focus, on typing or on a letter typed outside it", async () => {
    const { user, getByRole } = await start();
    document.addEventListener("submit", onSubmit);
    await user.keyboard("t");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      `${input}, autocomplete in list, 1 control, required`,
    );
    expect(document.activeElement).toBe(getByRole("combobox"));
    await user.keyboard("tok");
    expect(document.activeElement).toBe(getByRole("combobox"));
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });

  it("says politely that nothing matched the typed text", async () => {
    const view = setup(
      <Combobox>
        <ComboboxInput aria-label="City" />
        <ComboboxEmpty>No cities found</ComboboxEmpty>
        <ComboboxPopover>
          <ComboboxOption value="Tokyo">Tokyo</ComboboxOption>
        </ComboboxPopover>
      </Combobox>,
    );
    await act(() => virtual.start({ container: view.container }));
    await view.user.type(view.getByRole("combobox"), "zz");
    expect(await virtual.spokenPhraseLog()).toContain("polite: No cities found");
  });
});
