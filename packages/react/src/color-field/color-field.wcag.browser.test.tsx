import { describe, expect, it } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { render } from "../../test/render.js";
import { Description } from "../field/Description.js";
import { FieldError } from "../field/FieldError.js";
import { Label } from "../field/Label.js";
import { TextField } from "../text-field/TextField.js";
import { ColorField } from "./index.js";

describe("color field input and errors", () => {
  it("marks an invalid color and describes the error in text", async () => {
    const { container, unmount } = render(
      <TextField as="div" defaultValue="#ffffff" invalid>
        <Label>Accent color</Label>
        <ColorField />
        <Description>Hex only.</Description>
        <FieldError>Too light.</FieldError>
      </TextField>,
    );
    const input = container.querySelector("input")!;
    const description = input
      .getAttribute("aria-describedby")!
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(description).toEqual(["Hex only.", "Too light."]);
    expect(input.labels?.[0]?.textContent).toBe("Accent color");
    await expectNoAxeViolations(document.body, "invalid color field");
    unmount();
  });
});
