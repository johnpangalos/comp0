import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Button, DialogDescription, DialogTitle } from "../index.js";
import { Tour, TourContent, TourTrigger } from "./index.js";

const steps = [
  { target: "search", title: "Find anything", description: "Search projects and people." },
  { target: "updates", title: "Review updates", description: "Mentions and changes." },
];

async function start() {
  const view = setup(
    <Tour steps={steps}>
      <TourTrigger>Start tour</TourTrigger>
      <button type="button" data-tour-target="search">
        Search
      </button>
      <button type="button" data-tour-target="updates">
        Notifications
      </button>
      <TourContent>
        {({ step, stepIndex, stepCount, first, last, previous, next, close }) => (
          <>
            <p>
              Step {stepIndex + 1} of {stepCount}
            </p>
            <DialogTitle>{step.title}</DialogTitle>
            <DialogDescription>{step.description}</DialogDescription>
            <Button onClick={close}>Skip tour</Button>
            {!first && <Button onClick={previous}>Back</Button>}
            <Button onClick={next}>{last ? "Finish" : "Next"}</Button>
          </>
        )}
      </TourContent>
    </Tour>,
  );
  await act(() => virtual.start({ container: document.body }));
  return view;
}

async function read() {
  await act(() => virtual.clearSpokenPhraseLog());
  for (let step = 0; step < 30; step++) {
    await act(() => virtual.next());
    if ((await virtual.lastSpokenPhrase()) === "end of document") break;
  }
  return virtual.spokenPhraseLog();
}

const trigger = "button, Start tour, 1 control, not expanded, has popup dialog";

describe("tour for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the trigger opens a dialog, and reads nothing of the closed tour", async () => {
    await start();
    const spoken = await read();
    expect(spoken).toContain(trigger);
    expect(spoken).not.toContain("button, Skip tour");
  });

  it("reads the step as a modal dialog named and described by its title and text", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(trigger);
    await user.keyboard("{Enter}");
    const spoken = await read();
    expect(spoken).toContain("dialog, Find anything, Search projects and people., modal");
    expect(spoken).toContain("button, Next");
    expect(spoken).not.toContain("button, Back");
  });

  it("says the new step after Next and Back, which keep focus where it is", async () => {
    const { user, getByRole } = await start();
    await user.click(getByRole("button", { name: "Start tour" }));
    await user.click(getByRole("button", { name: "Next" }));
    expect(await virtual.spokenPhraseLog()).toContain(
      "polite: Review updates. Mentions and changes.",
    );
    await virtual.clearSpokenPhraseLog();
    await user.click(getByRole("button", { name: "Back" }));
    expect(await virtual.spokenPhraseLog()).toContain(
      "polite: Find anything. Search projects and people.",
    );
  });

  it("returns focus to the trigger and says so when the tour is finished", async () => {
    const { user, getByRole } = await start();
    await user.click(getByRole("button", { name: "Start tour" }));
    await user.click(getByRole("button", { name: "Skip tour" }));
    await act(async () => {});
    expect(await virtual.lastSpokenPhrase()).toBe(trigger);
  });
});
