import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { RangeSlider, RangeSliderThumb, RangeSliderTrack } from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

/** Reads on from where the reader is and returns everything it said. */
async function read(steps = 30) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

async function start({ disabled = false } = {}) {
  const view = setup(
    <form>
      <RangeSlider
        aria-label="Price range"
        defaultValue={[20, 60]}
        disabled={disabled}
        name="price"
      >
        <RangeSliderTrack>
          <div />
        </RangeSliderTrack>
        <RangeSliderThumb aria-label="Minimum price" thumb="start" />
        <RangeSliderThumb aria-label="Maximum price" thumb="end" />
      </RangeSlider>
    </form>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

const minimum = "slider, Minimum price, orientated horizontally";
const maximum = "slider, Maximum price, orientated horizontally";

describe("range slider for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the group and each thumb's name, bounds and value", async () => {
    await start();
    const spoken = await read(8);
    expect(spoken).toContain("group, Price range");
    expect(spoken).toContain(`${minimum}, max value 60, min value 0, 20`);
    expect(spoken).toContain(`${maximum}, max value 100, min value 20, 60`);
  });

  it("says the moved value and the other thumb's new bound, and submits nothing", async () => {
    const { user } = await start();
    document.addEventListener("submit", onSubmit);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(`${maximum}, max value 100, min value 21, 60`);
    expect(await read(8)).toContain(`${minimum}, max value 60, min value 0, 21`);
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });

  it("says a disabled thumb is disabled", async () => {
    const { user } = await start({ disabled: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      `${minimum}, max value 60, min value 0, disabled, 20`,
    );
  });
});
