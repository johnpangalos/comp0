import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Description, FieldError, Label } from "../field/index.js";
import { TextField } from "../text-field/index.js";
import { DateField, TimeField } from "./index.js";

async function start({ invalid = false } = {}) {
  const view = setup(
    <>
      <TextField as="div" invalid={invalid}>
        <Label>Departure date</Label>
        <DateField name="departure" min="2026-07-01" max="2026-08-31" />
        <Description>Trips run in July and August.</Description>
        <FieldError>Choose a departure date.</FieldError>
      </TextField>
      <TextField as="div">
        <Label>Pickup time</Label>
        <TimeField name="pickup" step={900} />
        <Description>Pickups run every 15 minutes.</Description>
      </TextField>
    </>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("date and time fields for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  // The virtual reader gives date and time inputs no role, so only name, value and text are said.
  it("says each input's label and description when focus lands on it", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("Departure date, Trips run in July and August.");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("Pickup time, Pickups run every 15 minutes.");
  });

  it("says the value the user entered when focus comes back", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("2026-07-15");
    await user.tab();
    await user.keyboard("09:15");
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe(
      "Departure date, 2026-07-15, Trips run in July and August.",
    );
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "Pickup time, 09:15, Pickups run every 15 minutes.",
    );
  });

  it("reads the error with its input, and no error while the field is valid", async () => {
    const { user } = await start({ invalid: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "Departure date, Trips run in July and August. Choose a departure date.",
    );
  });

  it("reads no error while the field is valid", async () => {
    await start();
    for (let step = 0; step < 12; step++) await act(() => virtual.next());
    const spoken = (await virtual.spokenPhraseLog()).join("\n");
    expect(spoken).toContain("Pickups run every 15 minutes.");
    expect(spoken).not.toContain("Choose a departure date.");
  });
});
