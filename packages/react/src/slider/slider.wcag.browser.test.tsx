import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { setup } from "../../test/render.js";
import { Slider } from "./index.js";

describe("slider with a single pointer", () => {
  it("takes the value of a place on the track that is clicked, without a drag", async () => {
    const onChange = vi.fn();
    setup(
      <Slider aria-label="Volume" defaultValue={10} onChange={onChange} style={{ width: 200 }} />,
    );
    const slider = page.getByRole("slider", { name: "Volume" });
    await slider.click();
    // The click lands on the middle of the track.
    await expect.element(slider).toHaveValue("50");
    expect(onChange).toHaveBeenLastCalledWith(50);
  });
});
