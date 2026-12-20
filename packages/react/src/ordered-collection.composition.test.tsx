import { Activity, createContext, use } from "react";
import { expect, it, vi } from "vitest";
import { setup } from "../test/render.js";
import {
  Carousel,
  CarouselSlide,
  CarouselViewport,
  ListBox,
  ListBoxOption,
  Steps,
  StepsItem,
  StepsList,
  Tree,
  TreeItem,
} from "./index.js";

it("stops sorting during teardown and resumes numbering when collections reconnect", () => {
  const collections = (mode: "visible" | "hidden", items: string[]) => (
    <Activity mode={mode}>
      <Tree aria-label="Files">
        {items.map((value) => (
          <TreeItem key={value} value={value}>
            {value}
          </TreeItem>
        ))}
      </Tree>
      <Carousel aria-label="Slides">
        <CarouselViewport>
          {items.map((value) => (
            <CarouselSlide key={value}>{value}</CarouselSlide>
          ))}
        </CarouselViewport>
      </Carousel>
      <Steps>
        <StepsList>
          {items.map((value) => (
            <StepsItem key={value} value={value}>
              {value}
            </StepsItem>
          ))}
        </StepsList>
      </Steps>
    </Activity>
  );
  const items = ["a", "b", "c", "d"];
  const { container, rerender, unmount } = setup(collections("visible", items));
  rerender(collections("hidden", items));
  rerender(collections("visible", items));
  rerender(collections("visible", items.slice(1)));
  expect(container.querySelector("[role=treeitem]")?.getAttribute("aria-setsize")).toBe("3");
  expect(container.querySelector("[aria-roledescription=slide]")?.getAttribute("aria-label")).toBe(
    "1 of 3",
  );
  expect(container.querySelector("li")?.getAttribute("data-step")).toBe("1");
  const compare = vi.spyOn(Node.prototype, "compareDocumentPosition");
  try {
    unmount();
    expect(compare).not.toHaveBeenCalled();
  } finally {
    compare.mockRestore();
  }
});

it("bounds document comparisons when a descendant replaces a batch of items", () => {
  const values = Array.from({ length: 100 }, (_, i) => String(i));
  const Start = createContext(0);
  function Options() {
    return values.slice(use(Start)).map((value) => (
      <ListBoxOption key={value} value={value}>
        {value}
      </ListBoxOption>
    ));
  }
  const list = (
    <ListBox aria-label="Files">
      <Options />
    </ListBox>
  );
  const { container, rerender } = setup(<Start value={0}>{list}</Start>);
  const compare = vi.spyOn(Node.prototype, "compareDocumentPosition");
  try {
    rerender(<Start value={90}>{list}</Start>);
    // Allow one sort of the old order and one of the final order, independent of removals.
    expect(compare.mock.calls.length).toBeLessThan(2 * values.length);
    const stops = container.querySelectorAll('[role=option][tabindex="0"]');
    expect(stops).toHaveLength(1);
    expect(stops[0]?.textContent).toBe("90");
  } finally {
    compare.mockRestore();
  }
});
