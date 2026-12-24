import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { CopyButton } from "./index.js";

describe("copy button timing", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("keeps the outcome as long as resetDelay says and stays usable after it", async () => {
    const { getByRole } = setup(
      <CopyButton aria-label="Copy" resetDelay={60_000} value="text">
        c
      </CopyButton>,
    );
    const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    vi.useFakeTimers();
    const button = getByRole("button", { name: "Copy" });
    await act(async () => button.click());
    await act(() => vi.advanceTimersByTimeAsync(59_000));
    expect(getByRole("status").textContent).toBe("Copied");
    await act(() => vi.advanceTimersByTimeAsync(1_000));
    expect(getByRole("status").textContent).toBe("");
    expect(getByRole("button", { name: "Copy" })).toBe(button);
    await act(async () => button.click());
    expect(write).toHaveBeenCalledTimes(2);
    expect(getByRole("status").textContent).toBe("Copied");
  });
});
