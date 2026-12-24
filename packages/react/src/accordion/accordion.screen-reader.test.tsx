import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "./index.js";

/** Reads on from where the reader is and returns everything it said. */
async function read(steps = 30) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

async function start() {
  const view = setup(
    <Accordion defaultValue="shipping">
      {["Shipping", "Returns", "Gifts"].map((title) => (
        <AccordionItem disabled={title === "Gifts"} key={title} value={title.toLowerCase()}>
          <AccordionHeader>
            <AccordionTrigger>{title}</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>{`About ${title}`}</AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("accordion for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads headings, triggers with their state, and only the open panel", async () => {
    await start();
    const spoken = await read();
    expect(spoken).toContain("heading, Returns, level 3");
    // The open item of a single accordion cannot be closed, so APG marks it disabled.
    expect(spoken).toContain("button, Shipping, 1 control, disabled, expanded");
    expect(spoken).toContain("region, Shipping");
    expect(spoken).toContain("About Shipping");
    expect(spoken).toContain("button, Returns, 1 control, not expanded");
    expect(spoken).toContain("button, Gifts, 1 control, disabled, not expanded");
    expect(spoken).not.toContain("About Returns");
  });

  it("says the newly opened section and drops the one it closed", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Returns, 1 control, not expanded");
    await user.keyboard("{Enter}");
    const spoken = await read();
    expect(spoken).toContain("button, Returns, 1 control, disabled, expanded");
    expect(spoken).toContain("button, Shipping, 1 control, not expanded");
    expect(spoken).toContain("About Returns");
    expect(spoken).not.toContain("About Shipping");
  });

  it("acts on no letter, whether focus is outside it or on a trigger", async () => {
    const { user } = await start();
    await user.keyboard("r");
    await user.tab();
    await user.keyboard("r");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "button, Shipping, 1 control, disabled, expanded",
    );
    expect(await read()).not.toContain("About Returns");
  });
});
