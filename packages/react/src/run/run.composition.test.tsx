import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "../../test/render.js";
import { Run, RunList, RunStep, RunSummary, type RunStatus } from "./index.js";

function Fixture({ text, status = "running" }: { text: string; status?: RunStatus }) {
  return (
    <Run aria-label="Release" status={status}>
      <RunSummary data-testid="summary">{text}</RunSummary>
      <RunList>
        <RunStep status="complete">Build, done</RunStep>
        <RunStep status="running">
          Test, running
          <RunList>
            <RunStep status="pending">Browser tests, waiting</RunStep>
          </RunList>
        </RunStep>
      </RunList>
    </Run>
  );
}

const advance = (time: number) => act(() => vi.advanceTimersByTime(time));

describe("run composition", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("lists steps with their status, nested ones included", () => {
    const { getByRole, getAllByRole } = render(<Fixture text="1 of 3" />);
    expect(getByRole("group", { name: "Release" }).getAttribute("data-status")).toBe("running");
    expect(getAllByRole("listitem").map((item) => item.getAttribute("data-status"))).toEqual([
      "complete",
      "running",
      "pending",
    ]);
  });

  it("shows every summary at once but announces them at a steady pace", () => {
    const { getByRole, getByTestId, rerender } = render(<Fixture text="1 of 9" />);
    advance(1000);
    expect(getByRole("status").textContent).toBe("");
    rerender(<Fixture text="2 of 9" />);
    advance(0);
    expect(getByRole("status").textContent).toBe("2 of 9");
    rerender(<Fixture text="3 of 9" />);
    rerender(<Fixture text="4 of 9" />);
    expect(getByTestId("summary").textContent).toBe("4 of 9");
    advance(1000);
    expect(getByRole("status").textContent).toBe("");
    advance(4000);
    expect(getByRole("status").textContent).toBe("4 of 9");
  });

  it("announces how the task ended without waiting", () => {
    const { getByRole, rerender } = render(<Fixture text="1 of 9" />);
    rerender(<Fixture text="2 of 9" />);
    advance(0);
    rerender(<Fixture text="Failed at step 3" status="error" />);
    expect(getByRole("status").textContent).toBe("Failed at step 3");
  });
});
