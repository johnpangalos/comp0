import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Label } from "../field/index.js";
import { TextArea } from "../text-area/index.js";
import { TextField } from "../text-field/index.js";
import { CharacterCount } from "./index.js";

afterEach(async () => {
  await act(() => virtual.stop());
});

describe("character count for a screen reader", () => {
  it("reads the count with its field and announces what is left after each change", async () => {
    const view = setup(
      <TextField as="div" defaultValue="">
        <Label>Short biography</Label>
        <TextArea maxLength={3} />
        <CharacterCount maxLength={3} />
      </TextField>,
    );
    await act(() => virtual.start({ container: view.container }));
    await view.user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "textbox, Short biography, 3 characters remaining",
    );
    await view.user.keyboard("a");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: 2 characters remaining");
    await view.user.keyboard("b");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: 1 character remaining");
    await view.user.keyboard("c");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: 0 characters remaining");
    await view.user.keyboard("{Backspace}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: 1 character remaining");
  });
});
