import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Description } from "../field/Description.js";
import { FieldError } from "../field/FieldError.js";
import { Label } from "../field/Label.js";
import { Input, TextField } from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

async function start() {
  const view = setup(
    <form>
      <TextField required validate="native">
        <Label>Email</Label>
        <Input autoComplete="email" name="email" placeholder="you@example.com" type="email" />
        <Description>We only use this for receipts.</Description>
        <FieldError />
      </TextField>
      <TextField>
        <Label>Secret</Label>
        <Input autoComplete="current-password" type="password" />
      </TextField>
      <button>Send</button>
    </form>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

const email = "textbox, Email, We only use this for receipts.";

describe("text field for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the label, description, placeholder and requirement on focus", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      `${email}, placeholder you@example.com, required`,
    );
  });

  it("says the typed value, which submits and moves nothing", async () => {
    const { user, getByRole } = await start();
    document.addEventListener("submit", onSubmit);
    await user.tab();
    await user.keyboard("a@b.co");
    expect(document.activeElement).toBe(getByRole("textbox", { name: "Email" }));
    await user.tab();
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe(
      "textbox, Email, a@b.co, We only use this for receipts., required",
    );
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });

  it("says the field is invalid and why after a failed submit", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    // jsdom's own constraint message.
    expect(await virtual.lastSpokenPhrase()).toBe(
      "textbox, Email, We only use this for receipts. Constraints not satisfied, invalid, placeholder you@example.com, required",
    );
  });

  it("takes a pasted password from a password manager's field", async () => {
    const { user, container } = await start();
    const secret = container.querySelector<HTMLInputElement>('[type="password"]')!;
    await act(() => secret.focus());
    await user.paste("correct horse");
    expect(secret.value).toBe("correct horse");
    expect(secret.autocomplete).toBe("current-password");
    expect(secret.getAttribute("data-value")).toBeNull();
    expect(await virtual.spokenPhraseLog()).toContain("Secret");
  });
});
