import { expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { act } from "react";
import { render } from "../../test/render.js";
import { PinInput, PinInputField } from "./index.js";

function renderCode(onComplete: (code: string) => void) {
  return render(
    <PinInput aria-label="Verification code" onComplete={onComplete}>
      {[1, 2, 3, 4].map((digit) => (
        <PinInputField key={digit} aria-label={`Digit ${digit}`} />
      ))}
    </PinInput>,
  );
}

it("spreads a whole code inserted into the first field over all of them", async () => {
  const onComplete = vi.fn();
  const { container, unmount } = renderCode(onComplete);
  const values = () => [...container.querySelectorAll("input")].map((input) => input.value);

  await act(async () => userEvent.fill(page.getByRole("textbox", { name: "Digit 1" }), "4821"));
  expect(values()).toEqual(["4", "8", "2", "1"]);
  expect(onComplete).toHaveBeenCalledExactlyOnceWith("4821");

  await act(async () => userEvent.fill(page.getByRole("textbox", { name: "Digit 1" }), "97 31"));
  expect(values()).toEqual(["9", "7", "3", "1"]);
  unmount();
});

it("takes a pasted code from the clipboard", async () => {
  const onComplete = vi.fn();
  const { unmount } = renderCode(onComplete);
  const first = page.getByRole("textbox", { name: "Digit 1" });
  await act(async () => first.click());
  const data = new DataTransfer();
  data.setData("text", "4821");
  await act(async () => {
    first
      .element()
      .dispatchEvent(
        new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data }),
      );
  });
  expect(onComplete).toHaveBeenCalledExactlyOnceWith("4821");
  unmount();
});
