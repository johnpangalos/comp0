import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Timeline, TimelineItem, TimelineTime } from "./index.js";

/** Reads on from where the reader is and returns everything it said. */
async function read(steps = 30) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("timeline for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says a named list with each event's position, time and title", async () => {
    const { container } = setup(
      <Timeline aria-label="Release history">
        {["Build completed", "Deployed"].map((title) => (
          <TimelineItem key={title}>
            <span aria-hidden="true">dot</span>
            <TimelineTime dateTime="2026-07-14T09:15:00Z">09:15</TimelineTime>
            <h3>{title}</h3>
          </TimelineItem>
        ))}
      </Timeline>,
    );
    await act(() => virtual.start({ container }));
    const spoken = await read(16);
    expect(spoken).toContain("list, Release history");
    expect(spoken).toContain("listitem, level 1, position 1, set size 2");
    expect(spoken).toContain("listitem, level 1, position 2, set size 2");
    expect(spoken).toContain("09:15");
    expect(spoken).toContain("heading, Deployed, level 3");
    expect(spoken).not.toContain("dot");
  });
});
