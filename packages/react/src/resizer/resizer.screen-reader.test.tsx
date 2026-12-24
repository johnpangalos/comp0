import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Resizer } from "./index.js";

function Fixture() {
  const [width, setWidth] = useState(180);
  return (
    <section id="sidebar" aria-labelledby="sidebar-title">
      <span id="sidebar-title">Sidebar</span>
      <Resizer
        aria-controls="sidebar"
        aria-labelledby="sidebar-title"
        min={120}
        max={320}
        size={width}
        onResize={setWidth}
      />
    </section>
  );
}

async function start() {
  const view = setup(<Fixture />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

const separator = (size: number) =>
  `separator, Sidebar, orientated vertically, max value 320, min value 120, 1 control, ${size}`;

/** Steps off the separator and back, which reads its current value. */
async function reread() {
  await act(() => virtual.previous());
  await act(() => virtual.next());
  return virtual.lastSpokenPhrase();
}

describe("resizer for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the separator's name, orientation, range and size on focus", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(separator(180));
  });

  it("has the new size after arrows, Home, End and Enter", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(await reread()).toBe(separator(196));
    await user.keyboard("{End}");
    expect(await reread()).toBe(separator(320));
    await user.keyboard("{Home}");
    expect(await reread()).toBe(separator(120));
    await user.keyboard("{End}{Enter}");
    expect(await reread()).toBe(separator(120));
    await user.keyboard("{Enter}");
    expect(await reread()).toBe(separator(320));
  });
});
