import { afterAll, beforeAll, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "../../test/render.js";
import { VideoReview, VideoReviewMedia, VideoReviewScrubber } from "./index.js";

let clip: string;
beforeAll(async () => {
  const response = await fetch("/apps/docs/public/video-review-demo.webm");
  const source = new Blob([await response.arrayBuffer()], { type: "video/webm" });
  clip = URL.createObjectURL(source);
});
afterAll(() => URL.revokeObjectURL(clip));

it("does not start moving by itself and leaves the native pause controls on", async () => {
  const { container } = render(
    <VideoReview>
      <VideoReviewMedia src={clip} preload="auto" />
      <VideoReviewScrubber aria-label="Video position" />
    </VideoReview>,
  );
  await expect.element(page.getByRole("slider")).toBeEnabled();
  const video = container.querySelector("video")!;
  expect(video.autoplay).toBe(false);
  expect(video.paused).toBe(true);
  expect(video.controls).toBe(true);
});
