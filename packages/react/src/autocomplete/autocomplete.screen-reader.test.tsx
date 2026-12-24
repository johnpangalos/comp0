import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Label } from "../field/index.js";
import { ListBox, ListBoxOption } from "../list-box/index.js";
import { SearchField, SearchFieldInput } from "../search-field/index.js";
import { Autocomplete, AutocompleteEmpty, containsText } from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

async function start() {
  const view = setup(
    <form>
      <Autocomplete filter={containsText}>
        <SearchField as="div">
          <Label>Destination</Label>
          <SearchFieldInput name="destination" />
          <ListBox aria-label="Destinations">
            {["Lisbon", "Singapore", "Tokyo"].map((city) => (
              <ListBoxOption key={city} value={city.toLowerCase()}>
                {city}
              </ListBoxOption>
            ))}
          </ListBox>
        </SearchField>
      </Autocomplete>
    </form>,
  );
  view.container.querySelector("form")!.addEventListener("submit", onSubmit);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function readAll() {
  for (let step = 0; step < 10; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

const box = "searchbox, Destination, autocomplete in list, 1 control";

describe("autocomplete for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
    onSubmit.mockClear();
  });

  it("says what the field does and reads every option with its position", async () => {
    await start();
    expect((await readAll()).slice(0, 9)).toEqual([
      "form",
      "Destination",
      box,
      "listbox, Destinations, orientated vertically",
      "option, Lisbon, not selected, position 1, set size 3",
      "option, Singapore, not selected, position 2, set size 3",
      "option, Tokyo, not selected, position 3, set size 3",
      "end of listbox, Destinations, orientated vertically",
      "end of form",
    ]);
  });

  it("reads only the options that match, and the chosen one as selected", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(box);
    await user.keyboard("to{Enter}");
    await virtual.clearSpokenPhraseLog();
    const spoken = await readAll();
    expect(spoken).toContain("option, Tokyo, selected, position 1, set size 1");
    expect(spoken.join()).not.toMatch(/Lisbon|Singapore/);
  });

  it("changes no context when the field is focused, typed in or an option is chosen", async () => {
    const { user, container } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(box);
    await user.keyboard("o{ArrowDown}{Enter}");
    expect(document.activeElement).toBe(container.querySelector("input"));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("says when nothing matches, each time the list comes up empty", async () => {
    const view = setup(
      <Autocomplete filter={containsText}>
        <SearchField as="div">
          <Label>Destination</Label>
          <SearchFieldInput />
          <ListBox aria-label="Destinations">
            <ListBoxOption value="lisbon">Lisbon</ListBoxOption>
          </ListBox>
          <AutocompleteEmpty>No matches</AutocompleteEmpty>
        </SearchField>
      </Autocomplete>,
    );
    await act(() => virtual.start({ container: view.container }));
    const status = view.getByRole("status");
    const input = view.getByRole("searchbox");
    await view.user.type(input, "Lis");
    expect(status.textContent).toBe("");
    await view.user.type(input, "zz");
    await expect.poll(() => virtual.spokenPhraseLog()).toContain("polite: No matches");
    await view.user.clear(input);
    expect(status.textContent).toBe("");
    await act(() => virtual.clearSpokenPhraseLog());
    await view.user.type(input, "q");
    await expect.poll(() => virtual.spokenPhraseLog()).toContain("polite: No matches");
  });
});
