import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { ListBox, ListBoxOptGroup, ListBoxOption, ListBoxSeparator } from "./index.js";

const mint = "option, Mint, selected, position 1, set size 2";
const onChange = vi.fn();

async function start() {
  onChange.mockClear();
  const view = setup(
    <>
      <ListBox aria-label="Flavor" defaultValue="mint" onChange={onChange}>
        <ListBoxOptGroup aria-label="Fresh">
          <ListBoxOption value="mint">
            Mint
            <svg aria-hidden="true" />
          </ListBoxOption>
          <ListBoxOption value="basil">Basil</ListBoxOption>
        </ListBoxOptGroup>
        <ListBoxSeparator />
        <ListBoxOptGroup aria-label="Sweet">
          <ListBoxOption disabled value="plum">
            Plum
          </ListBoxOption>
        </ListBoxOptGroup>
      </ListBox>
      <button type="button">After</button>
    </>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("list box for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the named list, its groups and each option's state and position", async () => {
    await start();
    for (let step = 0; step < 8; step++) await act(() => virtual.next());
    expect(await virtual.spokenPhraseLog()).toEqual([
      "listbox, Flavor, orientated vertically",
      "group, Fresh",
      mint,
      "option, Basil, not selected, position 2, set size 2",
      "end of group, Fresh",
      "group, Sweet",
      "option, Plum, not selected, disabled, position 1, set size 1",
      "end of group, Sweet",
      "end of listbox, Flavor, orientated vertically",
    ]);
  });

  it("changes nothing when focus lands on the selected option", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(mint);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("says the option the arrows and typed letters move to is selected", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "option, Basil, selected, position 2, set size 2",
    );
    await user.keyboard("m");
    expect(await virtual.lastSpokenPhrase()).toBe(mint);
  });

  it("ignores a letter typed while focus is elsewhere", async () => {
    const { user } = await start();
    await user.keyboard("b");
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe("button, After");
    await user.keyboard("b");
    expect(await virtual.lastSpokenPhrase()).toBe("button, After");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("leaves a letter with Ctrl or Command to the browser", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Control>}b{/Control}{Meta>}b{/Meta}");
    expect(await virtual.lastSpokenPhrase()).toBe(mint);
    expect(onChange).not.toHaveBeenCalled();
  });
});
