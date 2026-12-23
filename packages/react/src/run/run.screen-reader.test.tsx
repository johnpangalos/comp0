import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Run, RunList, RunStep, RunSummary } from "./index.js";
import type { RunStatus } from "./index.js";

function Task({ status, summary }: { status: RunStatus; summary: string }) {
  return (
    <Run aria-label="Fix the export button" status={status}>
      <RunSummary>{summary}</RunSummary>
      <RunList>
        <RunStep status="complete">
          Read the open issues<span>, done</span>
        </RunStep>
        <RunStep status="running">
          Write the fix<span>, in progress</span>
          <RunList>
            <RunStep status="pending">
              Find the cause<span>, waiting</span>
            </RunStep>
          </RunList>
        </RunStep>
      </RunList>
    </Run>
  );
}

async function heard(action: () => unknown) {
  await act(() => virtual.clearSpokenPhraseLog());
  await action();
  return virtual.spokenPhraseLog();
}

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("run for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
    vi.useRealTimers();
  });

  it("reads the task, its line and each step's status and position", async () => {
    const view = setup(<Task status="running" summary="1 of 3 done." />);
    await act(() => virtual.start({ container: view.container }));
    for (let step = 0; step < 20; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("group, Fix the export button");
    expect(spoken).toContain("1 of 3 done.");
    expect(spoken).toContain("listitem, level 1, position 1, set size 2");
    expect(spoken).toContain(", done");
    expect(spoken).toContain(", in progress");
    expect(spoken).toContain("listitem, level 2, position 1, set size 1");
    expect(spoken).toContain(", waiting");
  });

  it("announces progress at a steady pace and the last line at once", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    const view = setup(<Task status="running" summary="Starting." />);
    await act(() => virtual.start({ container: view.container }));
    const show = (status: RunStatus, summary: string) =>
      act(async () => view.rerender(<Task status={status} summary={summary} />));
    const first = await heard(async () => {
      await show("running", "1 of 3 done.");
      await wait(1);
    });
    expect(first).toContain("polite: 1 of 3 done.");
    const held = await heard(async () => {
      await show("running", "2 of 3 done.");
      await wait(2000);
    });
    expect(held.join()).not.toContain("polite: 2 of 3 done.");
    expect(await heard(() => wait(3000))).toContain("polite: 2 of 3 done.");
    const ended = await heard(() => show("complete", "All steps done."));
    expect(ended).toContain("polite: All steps done.");
  });
});
