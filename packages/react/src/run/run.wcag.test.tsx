import { act } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Run, RunSummary } from "./index.js";

afterEach(() => {
  vi.useRealTimers();
});

it("keeps the summary on the page after its announcement clears", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  const task = (status: "running" | "error", line: string) => (
    <Run aria-label="Task" status={status}>
      <RunSummary>{line}</RunSummary>
    </Run>
  );
  const { getByRole, getAllByText, rerender } = setup(task("running", "Working."));
  rerender(task("error", "The tests failed."));
  expect(getByRole("status").textContent).toBe("The tests failed.");
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  expect(getByRole("status").textContent).toBe("");
  expect(getAllByText("The tests failed.")).toHaveLength(1);
});
