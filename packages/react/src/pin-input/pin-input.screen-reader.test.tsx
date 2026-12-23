import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { PinInput, PinInputField, type PinInputProps } from "./index.js";

async function start(props: PinInputProps = {}, invalid = false) {
  const view = setup(
    <form>
      <p>Verification code</p>
      <PinInput aria-label="Verification code" aria-describedby="status" name="otp" {...props}>
        {[1, 2, 3, 4].map((digit) => (
          <PinInputField
            key={digit}
            aria-label={`Digit ${digit}`}
            aria-invalid={invalid || undefined}
          />
        ))}
      </PinInput>
      <p id="status">
        {invalid ? "That code is wrong." : "Enter the 4-digit code from your email."}
      </p>
    </form>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function heard(action: () => Promise<unknown>) {
  await act(() => virtual.clearSpokenPhraseLog());
  await action();
  return virtual.spokenPhraseLog();
}

describe("pin input for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the named group, its instruction and each digit", async () => {
    await start();
    for (let step = 0; step < 10; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("group, Verification code, Enter the 4-digit code from your email.");
    expect(spoken).toContain("textbox, Digit 1");
    expect(spoken).toContain("textbox, Digit 4");
  });

  it("moves and submits nothing when a field receives focus", async () => {
    const onChange = vi.fn();
    const { user, getByRole } = await start({ defaultValue: "1234", onChange });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("textbox, Digit 1, 1");
    expect(document.activeElement).toBe(getByRole("textbox", { name: "Digit 1" }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("says the next digit while typing, and the value when moving back", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("textbox, Digit 1");
    expect(await heard(() => user.keyboard("1"))).toEqual(["textbox, Digit 2"]);
    expect(await heard(() => user.keyboard("{ArrowLeft}"))).toEqual(["textbox, Digit 1, 1"]);
  });

  it("submits nothing and keeps focus in the code when the code is complete", async () => {
    const submit = vi.fn((event: Event) => event.preventDefault());
    document.addEventListener("submit", submit);
    const { user } = await start();
    await user.tab();
    await user.keyboard("1234");
    expect(await virtual.lastSpokenPhrase()).toBe("textbox, Digit 4");
    expect(submit).not.toHaveBeenCalled();
    document.removeEventListener("submit", submit);
  });

  it("says a wrong code is invalid and describes why", async () => {
    const { user } = await start({ defaultValue: "1111" }, true);
    for (let step = 0; step < 6; step++) await act(() => virtual.next());
    expect(await virtual.spokenPhraseLog()).toContain(
      "group, Verification code, That code is wrong.",
    );
    expect(await heard(() => user.tab())).toEqual(["textbox, Digit 1, 1, invalid"]);
  });

  it("says a disabled code's fields are disabled", async () => {
    await start({ disabled: true });
    for (let step = 0; step < 6; step++) await act(() => virtual.next());
    expect(await virtual.spokenPhraseLog()).toContain("textbox, Digit 1, disabled");
  });
});
