import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Slider } from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

async function start() {
  const view = setup(
    <form>
      <label htmlFor="volume">Volume</label>
      <p id="hint">Applies to alerts</p>
      <Slider aria-describedby="hint" defaultValue={40} id="volume" name="volume" />
      <Slider aria-label="Balance" disabled />
    </form>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

const volume = (value: number) =>
  `slider, Volume, ${value}, Applies to alerts, orientated horizontally, max value 100, min value 0`;

describe("slider for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the label, value, description and range on focus, changing nothing", async () => {
    const { user } = await start();
    document.addEventListener("submit", onSubmit);
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(volume(40));
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });

  it("says the new value after a change, which submits and moves nothing", async () => {
    const { user, getByRole } = await start();
    document.addEventListener("submit", onSubmit);
    await user.tab();
    const slider = getByRole("slider", { name: "Volume" });
    // jsdom implements no key or pointer input on a range, so only the change event can be sent.
    fireEvent.change(slider, { target: { value: "75" } });
    expect(document.activeElement).toBe(slider);
    await user.tab({ shift: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(volume(75));
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });

  it("says a disabled slider is disabled", async () => {
    await start();
    for (let step = 0; step < 10; step++) await act(() => virtual.next());
    expect(await virtual.spokenPhraseLog()).toContain(
      "slider, Balance, 0, orientated horizontally, max value 100, min value 0, disabled",
    );
  });
});
