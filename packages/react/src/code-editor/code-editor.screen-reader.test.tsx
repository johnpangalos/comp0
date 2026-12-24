import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Description } from "../field/Description.js";
import { Label } from "../field/Label.js";
import { TextField } from "../text-field/TextField.js";
import { CodeEditor } from "./index.js";

function Source() {
  const [editing, setEditing] = useState(false);
  return (
    <TextField>
      <Label>Component source</Label>
      <button type="button" onClick={() => setEditing((current) => !current)}>
        {editing ? "Finish editing" : "Edit code"}
      </button>
      <Description>
        {editing ? "Editing. Tab moves to the next control." : "Read-only code preview."}
      </Description>
      <CodeEditor defaultValue="let a = 1;" readOnly={!editing} />
      <button type="button">Run</button>
    </TextField>
  );
}

async function start() {
  const view = setup(<Source />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("code editor for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the label, description and that the code is read only", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "textbox, Component source, Read-only code preview., read only",
    );
  });

  it("drops read only once editing, and lets Tab leave the editor", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "textbox, Component source, Editing. Tab moves to the next control.",
    );
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Run");
  });
});
