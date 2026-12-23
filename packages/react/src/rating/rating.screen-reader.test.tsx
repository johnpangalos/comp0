import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Rating, RatingItem } from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

function Stars({
  readOnly,
  disabled,
}: {
  readOnly?: boolean | undefined;
  disabled?: boolean | undefined;
}) {
  const [stars, setStars] = useState(2);
  return (
    <form>
      <span id="label">Rate your stay</span>
      <span id="hint">One is poor, three is great.</span>
      <Rating
        aria-labelledby="label"
        aria-describedby="hint"
        disabled={disabled}
        name="stay"
        onChange={setStars}
        readOnly={readOnly}
        required
        value={stars}
      >
        {[1, 2, 3].map((star) => (
          <RatingItem key={star} value={star} inputProps={{ "aria-label": `${star} of 3 stars` }}>
            <svg aria-hidden="true" />
          </RatingItem>
        ))}
      </Rating>
    </form>
  );
}

async function start(
  props: { readOnly?: boolean | undefined; disabled?: boolean | undefined } = {},
) {
  const view = setup(<Stars {...props} />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read(steps: number) {
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("rating for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the group's name, description and each star's state and position", async () => {
    await start();
    const spoken = await read(7);
    for (const phrase of [
      "radiogroup, Rate your stay, One is poor, three is great.",
      "radio, 1 of 3 stars, not checked, position 1, set size 3",
      "radio, 2 of 3 stars, checked, position 2, set size 3",
      "radio, 3 of 3 stars, not checked, position 3, set size 3",
    ]) {
      expect(spoken).toContain(phrase);
    }
  });

  // The virtual reader reads the checked attribute, which choosing a radio does not move,
  // so the new state is asserted on the input.
  it("says the chosen star on focus, checks it and submits nothing", async () => {
    const { user, getByRole } = await start();
    document.addEventListener("submit", onSubmit);
    await user.click(getByRole("radio", { name: "3 of 3 stars" }));
    expect(await virtual.lastSpokenPhrase()).toContain("radio, 3 of 3 stars");
    expect((getByRole("radio", { name: "3 of 3 stars" }) as HTMLInputElement).checked).toBe(true);
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });

  it("says a read-only rating is read only", async () => {
    await start({ readOnly: true });
    expect((await read(3)).join(" | ")).toMatch(/radiogroup, Rate your stay,.*read only/);
  });

  it("says a disabled rating's stars are disabled", async () => {
    await start({ disabled: true });
    expect(await read(5)).toContain(
      "radio, 1 of 3 stars, not checked, disabled, position 1, set size 3",
    );
  });
});
