import { expect, it } from "vitest";
import { commands, page } from "vitest/browser";
import { render } from "../../test/render.js";
import { RangeSlider, RangeSliderThumb, RangeSliderTrack } from "../index.js";

function slider(value: number) {
  return render(
    <RangeSlider aria-label="Price range" defaultValue={[value, value]} step={10}>
      <RangeSliderTrack data-track="" style={{ width: 200, height: 20 }} />
      <RangeSliderThumb thumb="start" aria-label="Start price" />
      <RangeSliderThumb thumb="end" aria-label="End price" />
    </RangeSlider>,
  );
}

async function pressTrack(x: number) {
  await commands.pointerSequence([
    { type: "move", selector: "[data-track]", x },
    { type: "down" },
    { type: "up" },
  ]);
}

it("parts thumbs that share a value with a single press on the track, either way", async () => {
  for (const [value, x, start, end] of [
    [100, 40, "20", "100"],
    [50, 40, "20", "50"],
    [50, 160, "50", "80"],
    [0, 160, "0", "80"],
  ] as const) {
    const { unmount } = slider(value);
    await pressTrack(x);
    await expect
      .element(page.getByRole("slider", { name: "Start price" }))
      .toHaveAttribute("aria-valuenow", start);
    await expect
      .element(page.getByRole("slider", { name: "End price" }))
      .toHaveAttribute("aria-valuenow", end);
    unmount();
  }
});
