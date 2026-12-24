import { afterEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { cleanupRoots, render } from "../../test/render.js";
import {
  FloatingPanel,
  FloatingPanelClose,
  FloatingPanelDragHandle,
  FloatingPanelGroup,
  FloatingPanelHeader,
  FloatingPanelResizeHandle,
  FloatingPanelSurface,
  FloatingPanelTitle,
} from "../index.js";

function Fixture({ open }: { open?: boolean }) {
  return (
    <FloatingPanelGroup as="div" data-testid="area" style={{ width: 600, height: 400 }}>
      <FloatingPanel
        {...(open === undefined ? { defaultOpen: true } : { open })}
        defaultPosition={{ x: 0, y: 0 }}
        defaultSize={{ width: 200, height: 150 }}
      >
        <FloatingPanelSurface>
          <FloatingPanelHeader>
            <FloatingPanelDragHandle style={{ width: 20, height: 20, padding: 0 }} />
            <FloatingPanelTitle>Layers</FloatingPanelTitle>
            <FloatingPanelClose>Close</FloatingPanelClose>
          </FloatingPanelHeader>
          <FloatingPanelResizeHandle
            style={{ position: "absolute", right: 0, bottom: 0, width: 20, height: 20 }}
          />
        </FloatingPanelSurface>
      </FloatingPanel>
    </FloatingPanelGroup>
  );
}

const show = () => render(<Fixture />);

const box = (name: string) => page.getByRole("button", { name }).element().getBoundingClientRect();
const surface = () => page.getByRole("dialog").element().getBoundingClientRect();
const clickArea = (x: number, y: number) =>
  userEvent.click(page.getByTestId("area"), { position: { x, y } });

describe("floating panel with a single pointer and no dragging", () => {
  afterEach(cleanupRoots);

  it("moves and resizes to where the next click after a handle lands", async () => {
    show();
    const area = () => page.getByTestId("area").element().getBoundingClientRect();
    const center = (name: string) => {
      const handle = box(name);
      return {
        x: handle.x + handle.width / 2 - area().x,
        y: handle.y + handle.height / 2 - area().y,
      };
    };
    await userEvent.click(page.getByRole("button", { name: "Move panel" }));
    await clickArea(300, 200);
    expect(center("Move panel").x).toBeCloseTo(300, -1);
    expect(center("Move panel").y).toBeCloseTo(200, -1);
    const placed = surface();
    await clickArea(50, 350);
    expect(surface().x).toBe(placed.x);

    await userEvent.click(page.getByRole("button", { name: "Resize panel" }));
    await clickArea(550, 360);
    expect(center("Resize panel").x).toBeCloseTo(550, -1);
    expect(center("Resize panel").y).toBeCloseTo(360, -1);
  });

  it("leaves the panel where it is on a second handle click or on Escape", async () => {
    show();
    const start = surface();
    await userEvent.click(page.getByRole("button", { name: "Move panel" }));
    await userEvent.click(page.getByRole("button", { name: "Move panel" }));
    await clickArea(300, 200);
    expect(surface().x).toBe(start.x);
    await userEvent.click(page.getByRole("button", { name: "Move panel" }));
    await userEvent.keyboard("{Escape}");
    await clickArea(300, 200);
    expect(surface().x).toBe(start.x);
    expect(surface().width).toBe(start.width);
  });

  it("only drags the panel when its header is dragged after a handle click", async () => {
    show();
    await userEvent.click(page.getByRole("button", { name: "Move panel" }));
    await userEvent.dragAndDrop(page.getByText("Layers"), page.getByTestId("area"), {
      sourcePosition: { x: 5, y: 5 },
      targetPosition: { x: 300, y: 200 },
    });
    // The header follows the pointer; the handle does not jump to it.
    const title = page.getByText("Layers").element().getBoundingClientRect();
    const area = page.getByTestId("area").element().getBoundingClientRect();
    expect(title.x + 5 - area.x).toBeCloseTo(300, 0);
    const dropped = surface();
    await clickArea(50, 350);
    expect(surface().x).toBe(dropped.x);
  });

  it("forgets a waiting move when the panel closes", async () => {
    const { rerender } = render(<Fixture open />);
    const start = surface();
    await userEvent.click(page.getByRole("button", { name: "Move panel" }));
    rerender(<Fixture open={false} />);
    rerender(<Fixture open />);
    await clickArea(300, 200);
    expect(surface().x).toBe(start.x);
  });
});
