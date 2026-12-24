import { describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxOption,
  ComboboxPopover,
} from "./index.js";

describe("ComboboxEmpty", () => {
  it("shows its message only while the open results match nothing", async () => {
    const { user, getByRole } = setup(
      <Combobox>
        <ComboboxInput aria-label="City" />
        <ComboboxEmpty>No cities found</ComboboxEmpty>
        <ComboboxPopover>
          <ComboboxOption value="Tokyo">Tokyo</ComboboxOption>
        </ComboboxPopover>
      </Combobox>,
    );
    const status = getByRole("status");
    await user.type(getByRole("combobox"), "to");
    expect(status.textContent).toBe("");
    await user.type(getByRole("combobox"), "zz");
    expect(status.textContent).toBe("No cities found");
    await user.keyboard("{Escape}");
    expect(status.textContent).toBe("");
  });
});
