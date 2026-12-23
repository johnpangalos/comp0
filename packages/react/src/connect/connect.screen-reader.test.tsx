import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import {
  Connect,
  ConnectCard,
  ConnectDisconnect,
  ConnectInput,
  ConnectInputSelect,
  ConnectInputTrigger,
  ConnectLines,
  ConnectOutput,
} from "./index.js";

const instructions =
  "Choose an output, then a matching input to connect. Escape cancels. Each input also has a source selector. When a card is focused, use Up and Down to visit cards, or Home and End for the first and last card.";

async function start() {
  // jsdom has no layout, which only the wires need.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  Object.assign(SVGElement.prototype, { getScreenCTM: () => null });
  const view = setup(
    <Connect aria-label="Flower connections" defaultValue={[{ from: "sun", to: "flower" }]}>
      <ConnectLines />
      <ConnectCard value="weather" label="Weather">
        <legend>Weather</legend>
        <ConnectOutput value="sun" label="Sun" kind="weather">
          <span aria-hidden="true">S</span>
        </ConnectOutput>
        <ConnectOutput value="rain" label="Rain" kind="weather">
          <span aria-hidden="true">R</span>
        </ConnectOutput>
      </ConnectCard>
      <ConnectCard value="garden" label="Garden">
        <legend>Garden</legend>
        <ConnectInput value="flower" label="Flower" kind="weather">
          <ConnectInputTrigger>
            <span aria-hidden="true">F</span>
          </ConnectInputTrigger>
          <details>
            <summary>Source</summary>
            <ConnectInputSelect />
            <ConnectDisconnect>Disconnect</ConnectDisconnect>
          </details>
        </ConnectInput>
      </ConnectCard>
    </Connect>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("connect for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
    vi.unstubAllGlobals();
    Reflect.deleteProperty(SVGElement.prototype, "getScreenCTM");
  });

  it("reads each card, port and connection, and not the wires", async () => {
    await start();
    for (let step = 0; step < 24; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken.slice(0, 2)).toEqual(["group, Flower connections", instructions]);
    expect(spoken).toContain(`group, Weather, ${instructions}`);
    expect(spoken).toContain(
      `button, Weather: Sun output (weather), sun, Connected to Garden: Flower (weather). ${instructions}, not pressed`,
    );
    expect(spoken).toContain(
      `button, Weather: Rain output (weather), rain, Not connected. ${instructions}, not pressed`,
    );
    expect(spoken).toContain(
      "button, Garden: Flower input (weather), Connected from Weather: Sun (weather)., disabled",
    );
    expect(spoken).toContain(
      "combobox, Garden: Flower source (weather), sun, has popup listbox, not expanded",
    );
    expect(spoken).toContain("button, Disconnect Garden: Flower");
    expect(spoken.join()).not.toMatch(/image|graphic/);
  });

  it("announces selecting, cancelling, connecting and disconnecting", async () => {
    const { user, container } = await start();
    const select = container.querySelector("select")!;
    await user.tab();
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "polite: Weather: Rain (weather) selected. Choose a matching input, or press Escape to cancel.",
    );
    await user.keyboard("{Escape}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: Connection cancelled.");
    await user.keyboard("{Enter}");
    await user.click(container.querySelector("[data-comp0='connect-input-trigger']")!);
    expect(await virtual.spokenPhraseLog()).toContain(
      "polite: Connected Weather: Rain (weather) to Garden: Flower (weather).",
    );
    await user.selectOptions(select, "");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: Disconnected Garden: Flower (weather).");
  });
});
