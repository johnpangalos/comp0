import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Label } from "../field/Label.js";
import { Meter } from "./index.js";

/** Reads on from where the reader is and returns everything it said. */
async function read(steps = 30) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("meter for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the meter's name, range and value", async () => {
    const { container } = setup(
      <div>
        <Label id="storage-label">Storage used</Label>
        <Meter aria-labelledby="storage-label" high={85} low={50} max={100} value={64}>
          <span />
        </Meter>
        <p>64 GB of 100 GB</p>
      </div>,
    );
    await act(() => virtual.start({ container }));
    const spoken = await read(8);
    expect(spoken).toContain("meter, Storage used, min value 0, max value 100, 64");
    expect(spoken).toContain("64 GB of 100 GB");
  });
});
