import { cleanup } from "@testing-library/react";
import { act, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "../../test/render.js";
import { Resizer } from "./index.js";

function Fixture() {
  const [width, setWidth] = useState(180);
  return (
    <div data-testid="area" style={{ position: "relative", width: 500, height: 200 }}>
      <section style={{ position: "relative", width, height: 200 }}>
        <Resizer
          aria-label="Sidebar"
          min={120}
          max={320}
          size={width}
          onResize={setWidth}
          style={{ position: "absolute", top: 0, right: 0, width: 24, height: 200 }}
        />
      </section>
      <button type="button" style={{ position: "absolute", top: 0, left: 400 }}>
        Other
      </button>
    </div>
  );
}

const separator = () => page.getByRole("separator", { name: "Sidebar" });
const value = () => separator().element().getAttribute("aria-valuenow");
const clickArea = (x: number) =>
  userEvent.click(page.getByTestId("area"), { position: { x, y: 100 }, force: true });

describe("resizer with a single pointer and no dragging", () => {
  afterEach(() => cleanup());

  it("resizes to where the next click after the separator lands", async () => {
    render(<Fixture />);
    await userEvent.click(separator());
    expect(value()).toBe("180");
    await clickArea(248);
    expect(value()).toBe("260");
    await clickArea(148);
    expect(value()).toBe("260");
  });

  it("is called off by Escape, a second click on the separator or a click on a control", async () => {
    render(<Fixture />);
    await userEvent.click(separator());
    await userEvent.keyboard("{Escape}");
    await clickArea(248);
    await userEvent.click(separator());
    await userEvent.click(separator());
    await clickArea(248);
    await userEvent.click(separator());
    await userEvent.click(page.getByRole("button", { name: "Other" }));
    await clickArea(248);
    expect(value()).toBe("180");
  });

  it("is called off by Escape after focus moved elsewhere", async () => {
    render(<Fixture />);
    await userEvent.click(separator());
    act(() => (page.getByRole("button", { name: "Other" }).element() as HTMLElement).focus());
    await userEvent.keyboard("{Escape}");
    await clickArea(248);
    expect(value()).toBe("180");
  });
});
