import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Description, Label } from "../index.js";
import { SearchField, SearchFieldClear, SearchFieldInput } from "./index.js";

const onSubmit = vi.fn();

async function start() {
  const view = setup(
    <SearchField as="div" onSubmit={onSubmit}>
      <Label>Search</Label>
      <Description>Recipes only.</Description>
      <SearchFieldInput name="query" />
      <SearchFieldClear aria-label="Clear search">x</SearchFieldClear>
    </SearchField>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("search field for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
    onSubmit.mockClear();
  });

  it("says the field's label and description, and no clear button while empty", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("searchbox, Search, Recipes only.");
    for (let step = 0; step < 5; step++) await act(() => virtual.next());
    expect((await virtual.spokenPhraseLog()).join()).not.toContain("Clear search");
  });

  it("changes nothing on focus, and searches only when asked", async () => {
    const onFormSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    document.addEventListener("submit", onFormSubmit);
    const { user, getByRole } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("searchbox, Search, Recipes only.");
    await user.keyboard("cats");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(getByRole("searchbox"));
    await user.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith("cats");
    document.removeEventListener("submit", onFormSubmit);
  });

  it("says the clear button, and the emptied field it returns to", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("cats");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Clear search");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("searchbox, Search, Recipes only.");
  });
});
