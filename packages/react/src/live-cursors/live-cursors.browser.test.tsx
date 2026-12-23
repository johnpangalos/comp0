import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { expectNoAxeViolations } from "../../test/axe.js";
import { cleanupRoots, render } from "../../test/render.js";
import {
  LiveCursor,
  LiveCursors,
  LiveCursorsFollow,
  LiveCursorsText,
  LiveSelection,
  type LiveCursorsProps,
  type LiveCursorsTextProps,
} from "./index.js";

const text = "We sailed at six. The lighthouse came on.";
const anchor = {
  start: 22,
  end: 32,
  exact: "lighthouse",
  prefix: "six. The ",
  suffix: " came on.",
};

type FixtureProps = Pick<LiveCursorsProps, "onMove"> &
  Pick<LiveCursorsTextProps, "onSelectText"> & { body?: string };

function Fixture({ onMove, onSelectText, body = text }: FixtureProps) {
  return (
    <>
      <LiveCursors
        aria-label="Shared page"
        data-testid="surface"
        onMove={onMove}
        style={{ position: "relative", width: 400, height: 200 }}
      >
        <LiveCursorsText onSelectText={onSelectText}>{body}</LiveCursorsText>
        <LiveCursor
          value="jon"
          x={0.5}
          y={0.25}
          style={{
            position: "absolute",
            left: "var(--comp0-live-cursor-x)",
            top: "var(--comp0-live-cursor-y)",
          }}
        >
          Jon
        </LiveCursor>
        <LiveSelection value="maya" anchor={anchor} />
      </LiveCursors>
    </>
  );
}

const painted = () =>
  [...(CSS.highlights.get("comp0-live-selection") ?? [])].map((range) => String(range));

describe("live cursors", () => {
  afterEach(() => {
    cleanupRoots();
    document.getSelection()?.removeAllRanges();
  });

  it("places a pointer without letting it take input or reach assistive technology", async () => {
    const { container } = render(<Fixture />);
    const cursor = container.querySelector<HTMLElement>("[data-value=jon]")!;
    const surface = container.querySelector("[data-testid=surface]")!.getBoundingClientRect();
    expect(cursor.getBoundingClientRect().left - surface.left).toBe(200);
    expect(cursor.getBoundingClientRect().top - surface.top).toBe(50);
    expect(getComputedStyle(cursor).pointerEvents).toBe("none");
    expect(cursor.getAttribute("aria-hidden")).toBe("true");
    await expectNoAxeViolations(container);
  });

  it("paints a selection, follows text changes, and cleans up", async () => {
    const { rerender, unmount } = render(<Fixture />);
    expect(painted()).toEqual(["lighthouse"]);
    rerender(<Fixture body={`Later. ${text}`} />);
    await expect.poll(painted).toEqual(["lighthouse"]);
    unmount();
    expect(CSS.highlights.has("comp0-live-selection")).toBe(false);
  });

  it("reports this person's pointer as fractions, and null once it leaves", async () => {
    const onMove = vi.fn();
    render(<Fixture onMove={onMove} />);
    await userEvent.hover(page.getByTestId("surface"), { position: { x: 100, y: 100 } });
    await expect.poll(() => onMove.mock.lastCall?.[0]).toEqual({ x: 0.25, y: 0.5 });
    await userEvent.unhover(page.getByTestId("surface"));
    await expect.poll(() => onMove.mock.lastCall?.[0]).toBeNull();
  });

  it("reports this person's selected text once per change", async () => {
    const onSelectText = vi.fn();
    const { container } = render(<Fixture onSelectText={onSelectText} />);
    const node = container.querySelector("[data-comp0=live-cursors-text]")!.firstChild!;
    act(() => document.getSelection()!.setBaseAndExtent(node, 3, node, 9));
    await expect.poll(() => onSelectText.mock.lastCall?.[0]?.exact).toBe("sailed");
    act(() => document.getSelection()!.removeAllRanges());
    await expect.poll(() => onSelectText.mock.lastCall?.[0]).toBeNull();
    expect(onSelectText).toHaveBeenCalledTimes(2);
  });

  it("goes to a person's text or pointer and moves focus there", async () => {
    render(
      <LiveCursors aria-label="Shared page">
        <LiveCursorsFollow value="maya">Go to Maya</LiveCursorsFollow>
        <LiveCursorsFollow value="jon">Go to Jon</LiveCursorsFollow>
        <div style={{ height: 3000 }} />
        <LiveCursorsText>{text}</LiveCursorsText>
        <LiveSelection value="maya" anchor={anchor} />
        <LiveCursor value="jon" x={0} y={1}>
          Jon
        </LiveCursor>
      </LiveCursors>,
    );
    await page.getByRole("button", { name: "Go to Maya" }).click();
    const passage = document.querySelector("[data-comp0=live-cursors-text]")!;
    expect(document.activeElement).toBe(passage);
    expect(document.getSelection()!.anchorOffset).toBe(22);
    const box = passage.getBoundingClientRect();
    expect(box.top >= 0 && box.bottom <= innerHeight).toBe(true);

    await page.getByRole("button", { name: "Go to Jon" }).click();
    expect(document.activeElement).toBe(document.querySelector("[data-comp0=live-cursors]"));
  });
});
