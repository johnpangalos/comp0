import { describe, it } from "vitest";
import { render } from "../../test/render.js";
import { expectNoAxeViolations } from "../../test/axe.js";
import { Separator } from "./index.js";

describe("separator", () => {
  it("has no axe violations as a divider or as decoration, in either orientation", async () => {
    const { container, unmount } = render(
      <div>
        <Separator />
        <Separator role="presentation" />
        <Separator orientation="vertical" />
        <Separator orientation="vertical" role="presentation" />
      </div>,
    );
    await expectNoAxeViolations(container);
    unmount();
  });
});
