import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Description } from "../field/Description.js";
import { FieldError } from "../field/FieldError.js";
import { Label } from "../field/Label.js";
import { PasswordField, PasswordFieldInput, PasswordFieldToggle } from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

function SignIn() {
  const [error, setError] = useState(false);
  return (
    <form>
      <PasswordField as="div" invalid={error} onChange={() => setError(false)} required>
        <Label>Password</Label>
        <PasswordFieldInput
          autoComplete="current-password"
          name="password"
          onInvalid={() => setError(true)}
        />
        <PasswordFieldToggle />
        <Description>You can paste a password.</Description>
        <FieldError>Enter your password to sign in.</FieldError>
      </PasswordField>
      <button>Sign in</button>
    </form>
  );
}

async function start() {
  const view = setup(<SignIn />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("password field for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
    onSubmit.mockClear();
  });

  // The virtual reader gives a password input no role, so no "required" either.
  it("says the field's label and description, then what the toggle does", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("Password, You can paste a password.");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Show password, 1 control");
  });

  it("announces showing and hiding, without submitting or moving focus", async () => {
    const { user, getByRole } = await start();
    document.addEventListener("submit", onSubmit);
    await user.tab();
    await user.tab();
    const toggle = getByRole("button", { name: "Show password" });
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: Your password is visible.");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: Your password is hidden.");
    expect(document.activeElement).toBe(toggle);
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });

  it("says the field is invalid and why after an empty submit", async () => {
    const { user, container } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    await user.tab();
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe(
      "Password, You can paste a password. Enter your password to sign in.",
    );
    expect(container.querySelector("input")!.getAttribute("aria-invalid")).toBe("true");
    for (let step = 0; step < 4; step++) await act(() => virtual.next());
    expect(await virtual.spokenPhraseLog()).toContain("alert");
  });

  it("takes a pasted password and submits it", async () => {
    const { user, container } = await start();
    document.addEventListener("submit", onSubmit);
    await user.tab();
    await user.paste("correct horse");
    const input = container.querySelector("input")!;
    expect(input.value).toBe("correct horse");
    expect(input.autocomplete).toBe("current-password");
    await user.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(await virtual.spokenPhraseLog()).toContain("Password, You can paste a password.");
    document.removeEventListener("submit", onSubmit);
  });
});
