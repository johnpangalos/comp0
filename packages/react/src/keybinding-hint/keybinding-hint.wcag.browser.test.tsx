import { it } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { render } from "../../test/render.js";
import { KeybindingHint } from "./index.js";

it("puts the spoken keys on an element that may carry a name", async () => {
  const { container, unmount } = render(
    <p>
      <KeybindingHint keys="Mod+K" />
    </p>,
  );
  await expectNoAxeViolations(container, "standalone keybinding hint");
  unmount();
});
