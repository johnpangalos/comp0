import { expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "../../test/render.js";
import { Description } from "../field/Description.js";
import { Label } from "../field/Label.js";
import { Select, SelectOption, SelectPopover, SelectTrigger, SelectValue } from "./index.js";

it("names the trigger by its label and value, and describes it", async () => {
  render(
    <Select defaultValue="medium">
      <Label>Size</Label>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <Description>Fits true</Description>
      <SelectPopover>
        <SelectOption value="medium">Medium</SelectOption>
      </SelectPopover>
    </Select>,
  );
  const trigger = page.getByRole("button", { name: "Size Medium" });
  await expect.element(trigger).toHaveAccessibleName("Size Medium");
  await expect.element(trigger).toHaveAccessibleDescription("Fits true");
});
