import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Switch } from "./index.js";

const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());

async function start() {
  const view = setup(
    <form>
      <button type="button">Before</button>
      <Switch defaultChecked inputProps={{ "aria-describedby": "hint" }} name="alerts">
        <span />
        Enable alerts
      </Switch>
      <p id="hint">Sent by email</p>
      <Switch disabled>Text messages</Switch>
    </form>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("switch for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the label, description and state on focus", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("switch, Enable alerts, Sent by email, checked");
  });

  // The virtual reader reads "checked" from the attribute, which toggling does not change, so
  // the state after Space is read from the control itself.
  it("toggles with Space without submitting or moving focus", async () => {
    const { user, getByRole } = await start();
    document.addEventListener("submit", onSubmit);
    await user.tab();
    await user.tab();
    const control = getByRole("switch", { name: "Enable alerts" }) as HTMLInputElement;
    await user.keyboard(" ");
    expect(control.checked).toBe(false);
    expect(control.getAttribute("aria-checked")).toBe("false");
    expect(document.activeElement).toBe(control);
    expect(await virtual.lastSpokenPhrase()).toContain("switch, Enable alerts");
    expect(onSubmit).not.toHaveBeenCalled();
    document.removeEventListener("submit", onSubmit);
  });

  it("says a disabled switch is disabled and off", async () => {
    await start();
    for (let step = 0; step < 12; step++) await act(() => virtual.next());
    expect(await virtual.spokenPhraseLog()).toContain(
      "switch, Text messages, not checked, disabled",
    );
  });
});
