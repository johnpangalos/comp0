import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Description, FieldError, Label } from "../field/index.js";
import { TextField } from "../text-field/index.js";
import { TextArea } from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

async function start() {
  const view = setup(
    <form>
      <TextField as="div" required validate="native">
        <Label>Feedback</Label>
        <TextArea placeholder="Tell us what you think." />
        <Description>Be kind.</Description>
        <FieldError>Enter your feedback</FieldError>
      </TextField>
      <button>Send</button>
    </form>,
  );
  view.container.querySelector("form")!.addEventListener("submit", onSubmit);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

const resting = "textbox, Feedback, Be kind., placeholder Tell us what you think., required";

describe("text area for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
    onSubmit.mockClear();
  });

  it("says the label, description and requirement, and no error before there is one", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(resting);
    expect(await virtual.spokenPhraseLog()).not.toContain("Enter your feedback");
  });

  it("says invalid with the error after a failed submit, and stops once fixed", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "textbox, Feedback, Be kind. Enter your feedback, invalid, placeholder Tell us what you think., required",
    );
    await user.keyboard("hi");
    await user.tab();
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe(resting);
  });

  it("changes no context while text is typed", async () => {
    const { user, container } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(resting);
    await user.keyboard("first line{Enter}second line");
    expect(document.activeElement).toBe(container.querySelector("textarea"));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
