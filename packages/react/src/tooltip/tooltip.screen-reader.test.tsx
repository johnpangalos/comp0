import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Tooltip, TooltipArrow, TooltipContent, TooltipTrigger } from "./index.js";

async function start() {
  const view = setup(
    <Tooltip>
      <TooltipTrigger>Hover or focus</TooltipTrigger>
      <TooltipContent>
        Helpful context
        <TooltipArrow>▲</TooltipArrow>
      </TooltipContent>
    </Tooltip>,
  );
  await act(() => virtual.start({ container: document.body }));
  return view;
}

async function read(steps: number) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("tooltip for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads nothing of a closed tooltip", async () => {
    await start();
    const spoken = (await read(4)).join(" ");
    expect(spoken).toContain("button, Hover or focus");
    expect(spoken).not.toContain("Helpful context");
  });

  it("says the trigger's name and description on focus, and reads no arrow", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Hover or focus, Helpful context");
    const spoken = await read(5);
    expect(spoken).toContain("tooltip, Helpful context");
    expect(spoken.join(" ")).not.toContain("▲");
  });

  it("drops the description once Escape dismisses it", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Escape}");
    const spoken = await read(4);
    expect(spoken).toContain("button, Hover or focus");
    expect(spoken.join(" ")).not.toContain("Helpful context");
  });
});
