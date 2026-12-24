import { act } from "react";
import { expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "../../test/render.js";
import {
  ColorArea,
  ColorAreaThumb,
  ColorPicker,
  ColorPickerPopover,
  ColorPickerTrigger,
  ColorSlider,
} from "../index.js";

it("picks saturation, brightness and hue with single clicks, without a path or a drag", async () => {
  const onChange = vi.fn();
  const { unmount } = render(
    <ColorPicker defaultValue="#ff0000" onChange={onChange}>
      <ColorPickerTrigger />
      <ColorPickerPopover>
        <ColorArea style={{ position: "relative", width: 200, height: 100 }}>
          <ColorAreaThumb style={{ position: "absolute" }} />
        </ColorArea>
        <ColorSlider channel="hue" style={{ width: 200 }} />
      </ColorPickerPopover>
    </ColorPicker>,
  );
  await act(async () => page.getByRole("button", { name: "Choose color" }).click());
  await act(async () => page.getByRole("group", { name: "Color" }).click());
  expect(onChange).toHaveBeenLastCalledWith("#804040");
  // The click lands on the middle of the track: hue 180.
  await act(async () => page.getByRole("slider", { name: "Hue" }).click());
  expect(onChange).toHaveBeenLastCalledWith("#408080");
  unmount();
});
