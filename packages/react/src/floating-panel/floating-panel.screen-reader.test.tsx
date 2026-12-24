import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  FloatingPanel,
  FloatingPanelClose,
  FloatingPanelDragHandle,
  FloatingPanelGroup,
  FloatingPanelHeader,
  FloatingPanelResizeHandle,
  FloatingPanelSurface,
  FloatingPanelTitle,
  FloatingPanelTrigger,
} from "./index.js";

const keys = "key shortcuts Enter Space ArrowLeft ArrowRight ArrowUp ArrowDown Escape";

async function start() {
  const view = setup(
    <FloatingPanelGroup as="div">
      <FloatingPanel defaultOpen>
        <FloatingPanelTrigger>Layers</FloatingPanelTrigger>
        <FloatingPanelSurface>
          <FloatingPanelHeader>
            <FloatingPanelDragHandle />
            <FloatingPanelTitle>Layers</FloatingPanelTitle>
            <FloatingPanelClose>×</FloatingPanelClose>
          </FloatingPanelHeader>
          <button type="button">Header</button>
          <FloatingPanelResizeHandle />
        </FloatingPanelSurface>
      </FloatingPanel>
      <FloatingPanel>
        <FloatingPanelTrigger>Properties</FloatingPanelTrigger>
        <FloatingPanelSurface>
          <FloatingPanelTitle>Properties</FloatingPanelTitle>
          <button type="button">Rename</button>
        </FloatingPanelSurface>
      </FloatingPanel>
    </FloatingPanelGroup>,
  );
  await act(() => virtual.start({ container: document.body }));
  return view;
}

const button = (name: string) => `[aria-label="${name}"]`;

describe("floating panel for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the triggers, the open panel and its handles, and no closed panel", async () => {
    await start();
    for (let step = 0; step < 14; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("button, Layers, 1 control, expanded, has popup dialog");
    expect(spoken).toContain("dialog, Layers");
    expect(spoken).toContain(`button, Move panel, ${keys}`);
    expect(spoken).toContain("heading, Layers, level 2");
    expect(spoken).toContain("button, Close panel");
    expect(spoken).toContain(`button, Resize panel, ${keys}`);
    expect(spoken).toContain("button, Properties, 1 control, not expanded, has popup dialog");
    expect(spoken).not.toContain("button, Rename");
  });

  it("says that a panel closed and that it opened again", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.keyboard("{Escape}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "button, Layers, 1 control, not expanded, has popup dialog",
    );
    await user.keyboard("{Enter}");
    expect(await virtual.spokenPhraseLog()).toContain("dialog, Layers");
  });

  it("announces a keyboard move from start to finish", async () => {
    const { user, getByRole } = await start();
    act(() => getByRole("button", { name: "Move panel" }).focus());
    await user.keyboard("{Enter}");
    await expect
      .poll(() => virtual.spokenPhraseLog())
      .toContain(
        "polite: Moving panel. Use the arrow keys to make changes, Enter or Space to finish, Escape to cancel.",
      );
    await user.keyboard("{Escape}");
    await expect
      .poll(() => virtual.spokenPhraseLog())
      .toContain("polite: Panel movement cancelled.");
  });

  it("announces what a click on a handle waits for", async () => {
    const { user, baseElement } = await start();
    // jsdom has no pointer capture.
    for (const element of baseElement.querySelectorAll<HTMLElement>("button")) {
      element.setPointerCapture = () => {};
      element.hasPointerCapture = () => false;
    }
    await user.click(baseElement.querySelector(button("Move panel"))!);
    await expect
      .poll(() => virtual.spokenPhraseLog())
      .toContain(
        "polite: Moving panel. Click where the move handle should go, or use the arrow keys. Escape cancels.",
      );
    await user.click(baseElement.querySelector(button("Resize panel"))!);
    await expect
      .poll(() => virtual.spokenPhraseLog())
      .toContain(
        "polite: Resizing panel. Click where the resize handle should go, or use the arrow keys. Escape cancels.",
      );
  });

  it("changes nothing when letters or arrows are typed without starting a move", async () => {
    const { user, getByRole } = await start();
    await user.keyboard("mrx ");
    await user.tab();
    await user.keyboard("mrx{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe(`button, Move panel, ${keys}`);
    expect((await virtual.spokenPhraseLog()).join(" ")).not.toContain("polite:");
    expect(getByRole("dialog", { name: "Layers" }).hasAttribute("data-moving")).toBe(false);
  });
});
