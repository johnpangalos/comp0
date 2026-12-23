import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  VideoReview,
  VideoReviewCapture,
  VideoReviewMarker,
  VideoReviewMedia,
  VideoReviewPreview,
  VideoReviewScrubber,
} from "./index.js";

/** Reads on from where the reader is and returns everything it said. */
async function read(steps = 30) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

// jsdom plays nothing, so the clip gets its length here.
function playable(element: HTMLVideoElement | null) {
  if (!element) return;
  Object.defineProperty(element, "duration", { configurable: true, value: 12 });
  element.pause = () => undefined;
}

async function start({ loaded = true } = {}) {
  const view = setup(
    <VideoReview aria-label="Harbour film review" as="section">
      <VideoReviewMedia ref={loaded ? playable : undefined} />
      <VideoReviewPreview>Draft span</VideoReviewPreview>
      <VideoReviewScrubber aria-label="Video position" step={1} />
      <VideoReviewMarker value="sunset" annotation={{ kind: "segment", start: 4.5, end: 6.5 }}>
        Jon
      </VideoReviewMarker>
      <VideoReviewMarker value="lamp" annotation={{ kind: "frame", time: 9 }}>
        Priya
      </VideoReviewMarker>
      <VideoReviewCapture edge="start">Set start</VideoReviewCapture>
    </VideoReview>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

const scrubber = "slider, Video position, orientated horizontally, max value 12, min value 0";

describe("video review for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the region, position in time, and where each marker sits, not the preview", async () => {
    await start();
    const spoken = await read(12);
    expect(spoken).toContain("region, Harbour film review");
    expect(spoken).toContain(`${scrubber}, current value 0:00.00 of 0:12.00`);
    expect(spoken).toContain("button, Jon, Segment from 0:04.50 to 0:06.50, not pressed");
    expect(spoken).toContain("button, Priya, Frame at 0:09.00, not pressed");
    expect(spoken).toContain("button, Set start");
    expect(spoken).not.toContain("Draft span");
  });

  it("says a chosen marker is pressed and where the video went", async () => {
    const { user, getByRole } = await start();
    await user.click(getByRole("button", { name: "Priya" }));
    const spoken = await read(12);
    expect(spoken).toContain("button, Priya, Frame at 0:09.00, pressed");
    expect(spoken).toContain(`${scrubber}, current value 0:09.00 of 0:12.00`);
  });

  it("says the controls are disabled until the video has a length", async () => {
    await start({ loaded: false });
    const spoken = await read(12);
    expect(spoken).toContain("button, Set start, disabled");
    expect(spoken).toContain("button, Priya, Frame at 0:09.00, disabled, not pressed");
  });
});
