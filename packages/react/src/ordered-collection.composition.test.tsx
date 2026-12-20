import { Activity } from "react";
import { expect, it, vi } from "vitest";
import { setup } from "../test/render.js";
import {
  Carousel,
  CarouselSlide,
  CarouselViewport,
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
