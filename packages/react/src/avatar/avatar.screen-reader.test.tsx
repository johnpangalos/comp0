import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Avatar, AvatarFallback, AvatarImage } from "./index.js";

/** Reads on from where the reader is and returns everything it said. */
async function read(steps = 30) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

async function start() {
  const view = setup(
    <Avatar>
      <AvatarImage alt="Maya" src="/avatars/maya.webp" />
      <AvatarFallback>
        <span>Maya</span>
        <span aria-hidden="true">M</span>
      </AvatarFallback>
    </Avatar>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("avatar for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the person's name once while the picture loads, not the initial", async () => {
    await start();
    expect(await read(1)).toEqual(["Maya"]);
  });

  it("says one named image once it has loaded", async () => {
    const { container } = await start();
    act(() => {
      container.querySelector("img")!.dispatchEvent(new Event("load"));
    });
    expect(new Set(await read(4))).toEqual(new Set(["image, Maya"]));
  });

  it("keeps saying the name when the picture fails", async () => {
    const { container } = await start();
    act(() => {
      container.querySelector("img")!.dispatchEvent(new Event("error"));
    });
    expect(new Set(await read(4))).toEqual(new Set(["Maya"]));
  });
});
