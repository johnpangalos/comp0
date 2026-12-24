import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Steps, StepsItem, StepsList, StepsPanel, StepsTrigger } from "./index.js";

afterEach(async () => {
  await act(() => virtual.stop());
});

async function start(defaultValue = "payment") {
  const view = setup(
    <Steps as="div" defaultValue={defaultValue}>
      <StepsList aria-label="Checkout">
        <StepsItem value="shipping">
          <StepsTrigger>Shipping</StepsTrigger>
        </StepsItem>
        <StepsItem value="payment">
          <StepsTrigger>Payment</StepsTrigger>
        </StepsItem>
        <StepsItem value="review">Review</StepsItem>
      </StepsList>
      <StepsPanel value="shipping">Where should we send your order?</StepsPanel>
      <StepsPanel value="payment">How would you like to pay?</StepsPanel>
      <StepsPanel value="review">Check everything.</StepsPanel>
    </Steps>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function readAll() {
  for (let step = 0; step < 18; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("steps for a screen reader", () => {
  it("reads the named list, each step's position, the current step and only its panel", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken.slice(0, 16)).toEqual([
      "list, Checkout",
      "listitem, level 1, position 1, set size 3",
      "button, Shipping",
      "end of listitem, level 1, position 1, set size 3",
      "listitem, level 1, position 2, set size 3",
      "button, Payment, current step",
      "end of listitem, level 1, position 2, set size 3",
      "listitem, level 1, position 3, set size 3",
      "Review",
      "end of listitem, level 1, position 3, set size 3",
      "end of list, Checkout",
      "region, Payment",
      "How would you like to pay?",
      "end of region, Payment",
      "list, Checkout",
      "listitem, level 1, position 1, set size 3",
    ]);
    expect(spoken).not.toContain("Where should we send your order?");
    expect(spoken).not.toContain("Check everything.");
  });

  it("says which step is current once a trigger moves to it", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Shipping");
    await user.keyboard("{Enter}");
    await user.tab();
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe("button, Shipping, current step");
  });

  it("says that a step without a trigger is the current one", async () => {
    await start("review");
    expect(await readAll()).toContain("listitem, level 1, current step, position 3, set size 3");
  });
});
