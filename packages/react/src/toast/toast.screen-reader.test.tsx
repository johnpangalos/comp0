import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Toast, ToastClose, ToastProvider, ToastRegion, useToast } from "./index.js";

function Triggers() {
  const { notify, update } = useToast();
  const [upload, setUpload] = useState("");
  return (
    <>
      <button type="button" onClick={() => setUpload(notify("Uploading photo", { timeout: null }))}>
        Upload
      </button>
      <button type="button" onClick={() => update(upload, "Photo uploaded")}>
        Finish
      </button>
      <button
        type="button"
        onClick={() => notify("Connection lost.", { kind: "alert", timeout: null })}
      >
        Go offline
      </button>
    </>
  );
}

async function start() {
  const view = setup(
    <ToastProvider>
      <Triggers />
      <ToastRegion>
        {(toast) => (
          <Toast toast={toast}>
            <span>{toast.content}</span>
            <ToastClose>
              <svg aria-hidden="true" />
            </ToastClose>
          </Toast>
        )}
      </ToastRegion>
    </ToastProvider>,
  );
  await act(() => virtual.start({ container: document.body }));
  return view;
}

async function read(steps: number) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("toast for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says nothing about notifications while there are none", async () => {
    await start();
    const spoken = await read(6);
    expect(spoken).toContain("button, Go offline");
    expect(spoken.join()).not.toContain("Notifications");
  });

  it("keeps a live region in the page before the first toast, which arrives inside it", async () => {
    const { container, user, getByRole } = await start();
    const live = container.querySelector("[aria-live=polite]");
    expect(live?.childNodes).toHaveLength(0);
    await user.click(getByRole("button", { name: "Upload" }));
    expect(live?.contains(getByRole("status"))).toBe(true);
    await user.click(getByRole("button", { name: "Go offline" }));
    // An alert announces itself, so the region around it would say it twice.
    expect(live?.getAttribute("aria-live")).toBe("off");
  });

  it("announces a toast's change of text without moving focus", async () => {
    const { user, getByRole } = await start();
    await user.click(getByRole("button", { name: "Upload" }));
    await virtual.clearSpokenPhraseLog();
    await user.click(getByRole("button", { name: "Finish" }));
    expect(await virtual.spokenPhraseLog()).toContain("polite: Photo uploaded");
    expect(document.activeElement).toBe(getByRole("button", { name: "Finish" }));
  });

  it("reads the named region, each toast's kind, its message and its dismiss button", async () => {
    const { user, getByRole } = await start();
    await user.click(getByRole("button", { name: "Upload" }));
    await user.click(getByRole("button", { name: "Go offline" }));
    const spoken = await read(20);
    for (const phrase of [
      "region, Notifications",
      "status",
      "Uploading photo",
      "alert",
      "Connection lost.",
      "button, Dismiss notification",
    ]) {
      expect(spoken).toContain(phrase);
    }
  });

  it("says the dismiss button on focus, and drops a dismissed toast", async () => {
    const { user, getByRole } = await start();
    await user.click(getByRole("button", { name: "Upload" }));
    await user.click(getByRole("button", { name: "Go offline" }));
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Dismiss notification");
    await user.keyboard("{Enter}");
    await act(() => virtual.stop());
    await act(() => virtual.start({ container: document.body }));
    const spoken = await read(16);
    expect(spoken).toContain("Connection lost.");
    expect(spoken).not.toContain("Uploading photo");
  });
});
