import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  ToolCall,
  ToolCallApprove,
  ToolCallDecision,
  ToolCallState,
  ToolCallTitle,
  type ToolCallStatus,
} from "./index.js";

function Fixture() {
  const [status, setStatus] = useState<ToolCallStatus>("approval");
  return (
    <ToolCall status={status} onApprove={() => setStatus("running")}>
      <ToolCallTitle>Publish three pages</ToolCallTitle>
      <ToolCallState>{status === "approval" ? "Needs approval" : "Publishing"}</ToolCallState>
      <ToolCallDecision>
        <ToolCallApprove>Approve</ToolCallApprove>
      </ToolCallDecision>
    </ToolCall>
  );
}

describe("tool call announcements", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says what a button approves, then the new status", async () => {
    const { container, getByRole, user } = setup(<Fixture />);
    await act(() => virtual.start({ container }));
    const approve = getByRole("button", { name: "Approve" });
    await act(async () => approve.focus());
    expect(await virtual.lastSpokenPhrase()).toBe("button, Approve, Publish three pages");

    await act(() => virtual.clearSpokenPhraseLog());
    await user.keyboard("{Enter}");
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("polite: Publishing");
    expect(spoken).toContain("group, Publish three pages");
  });
});
