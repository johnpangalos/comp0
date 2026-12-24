import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, type Mock, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Description, FieldError, Label } from "../index.js";
import {
  ColorArea,
  ColorAreaThumb,
  ColorPicker,
  ColorPickerInput,
  ColorPickerPopover,
  ColorPickerTrigger,
  ColorPickerValue,
  ColorSlider,
  ColorSwatch,
} from "./index.js";

type Options = { id?: string; invalid?: boolean; onChange?: Mock };

async function start({ id, invalid, onChange }: Options = {}) {
  const view = setup(
    <form>
      <ColorPicker as="div" defaultValue="#0d9488" invalid={invalid} onChange={onChange}>
        <Label>Accent color</Label>
        <Description>Used for links.</Description>
        <ColorPickerTrigger id={id}>
          <ColorSwatch />
          <ColorPickerValue />
        </ColorPickerTrigger>
        <ColorPickerPopover aria-label="Accent color picker">
          <ColorArea aria-label="Saturation and brightness">
            <ColorAreaThumb />
          </ColorArea>
          <ColorSlider channel="hue" />
          <ColorPickerInput />
        </ColorPickerPopover>
        <FieldError>Pick a darker color.</FieldError>
      </ColorPicker>
    </form>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

const closed =
  "button, Accent color Choose color: #0d9488, Used for links., 1 control, not expanded, has popup dialog";

describe("color picker for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("names the trigger by its label and color, and reads nothing of the closed picker", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
    for (let step = 0; step < 8; step++) await act(() => virtual.next());
    const spoken = (await virtual.spokenPhraseLog()).join();
    expect(spoken).toContain("#0d9488");
    expect(spoken).not.toContain("slider");
    expect(spoken).not.toContain("Hex color");
  });

  it("keeps the color in the name of a trigger with its own id", async () => {
    const { user } = await start({ id: "accent" });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
  });

  it("says the dialog and each control in it as Tab moves", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.spokenPhraseLog()).toContain("dialog, Accent color picker");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "2D slider, Saturation and brightness, saturation, orientated horizontally, max value 100, min value 0, current value Saturation: 91%, brightness: 58%",
    );
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "2D slider, Saturation and brightness, brightness, orientated vertically, max value 100, min value 0, current value Brightness: 58%, saturation: 91%",
    );
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "slider, Hue, orientated horizontally, max value 360, min value 0, current value 175 degrees",
    );
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("textbox, Hex color, #0d9488");
  });

  it("says a malformed hex value is invalid", async () => {
    const { user, getByRole } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    const input = getByRole("textbox", { name: "Hex color" });
    await user.clear(input);
    await user.type(input, "zz{Enter}");
    await user.tab({ shift: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("textbox, Hex color, zz, invalid");
  });

  it("says an invalid picker's error with the trigger", async () => {
    const { user, getByRole } = await start({ invalid: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "button, Accent color Choose color: #0d9488, Used for links. Pick a darker color., 1 control, not expanded, has popup dialog",
    );
    // The virtual reader leaves aria-invalid off a button; browsers expose it.
    expect(getByRole("button").getAttribute("aria-invalid")).toBe("true");
  });

  it("changes nothing on focus, and typing a color submits nothing", async () => {
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    const onChange = vi.fn();
    document.addEventListener("submit", onSubmit);
    const { user, getByRole } = await start({ onChange });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(closed);
    await user.keyboard("{Enter}");
    await user.tab();
    await user.tab();
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
    const input = getByRole("textbox", { name: "Hex color" });
    await user.clear(input);
    await user.type(input, "#ff0000{Enter}");
    expect(onChange).toHaveBeenLastCalledWith("#ff0000");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(input);
    expect(await virtual.spokenPhraseLog()).toContain("textbox, Hex color, #0d9488");
    document.removeEventListener("submit", onSubmit);
  });
});
