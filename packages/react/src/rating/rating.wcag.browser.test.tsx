import { describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { render } from "../../test/render.js";
import { Rating, RatingItem } from "./index.js";

describe("rating errors and state", () => {
  it("reports a missing required rating in text on the group's first star", async () => {
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    const { container, unmount } = render(
      <form>
        <Rating aria-label="Stay" required>
          <RatingItem value={1} inputProps={{ "aria-label": "1 star" }} />
          <RatingItem value={2} inputProps={{ "aria-label": "2 stars" }} />
        </Rating>
      </form>,
    );
    const form = container.querySelector("form")!;
    form.addEventListener("submit", onSubmit);
    const first = container.querySelector("input")!;
    form.requestSubmit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(first.matches(":invalid")).toBe(true);
    expect(first.validationMessage).not.toBe("");
    expect(document.activeElement).toBe(first);
    unmount();
  });

  it("has no axe violations when read only", async () => {
    const { unmount } = render(
      <Rating aria-label="Stay" defaultValue={1} readOnly>
        <RatingItem value={1} inputProps={{ "aria-label": "1 star" }} />
      </Rating>,
    );
    await expectNoAxeViolations(document.body, "read-only rating");
    unmount();
  });
});
