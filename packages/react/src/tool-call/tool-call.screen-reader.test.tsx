import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  ToolCall,
  ToolCallApprove,
  ToolCallDecision,
  ToolCallDeny,
  ToolCallInput,
  ToolCallOutput,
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

function Call({ status }: { status: ToolCallStatus }) {
  return (
    <ToolCall status={status}>
      <ToolCallTitle>Book two ferry tickets</ToolCallTitle>
      <ToolCallState>{status}</ToolCallState>
      <ToolCallInput>48 EUR</ToolCallInput>
      <ToolCallDecision>
        <ToolCallDeny>Deny</ToolCallDeny>
        <ToolCallApprove>Approve</ToolCallApprove>
      </ToolCallDecision>
      <ToolCallOutput>Two seats held</ToolCallOutput>
    </ToolCall>
  );
}

function Denial() {
  const [status, setStatus] = useState<ToolCallStatus>("approval");
  return (
    <ToolCall status={status} onDeny={() => setStatus("denied")}>
      <ToolCallTitle>Book two ferry tickets</ToolCallTitle>
      <ToolCallState>{status === "approval" ? "Needs approval" : "Denied"}</ToolCallState>
      <ToolCallDecision>
        <ToolCallDeny>Deny</ToolCallDeny>
      </ToolCallDecision>
    </ToolCall>
  );
}

async function read(status: ToolCallStatus) {
  const { container } = setup(<Call status={status} />);
  await act(() => virtual.start({ container }));
  for (let step = 0; step < 12; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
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

  it("says the status and that the call was refused after Deny", async () => {
    const { container, getByRole, user } = setup(<Denial />);
    await act(() => virtual.start({ container }));
    await act(async () => getByRole("button", { name: "Deny" }).focus());
    expect(await virtual.lastSpokenPhrase()).toBe("button, Deny, Book two ferry tickets");
    await user.keyboard("{Enter}");
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("polite: Denied");
    expect(spoken).toContain("group, Book two ferry tickets");
  });

  it("reads the input and both buttons while waiting, and no result", async () => {
    const spoken = await read("approval");
    expect(spoken).toContain("group, Book two ferry tickets");
    expect(spoken).toContain("48 EUR");
    expect(spoken).toContain("button, Deny, Book two ferry tickets");
    expect(spoken).toContain("button, Approve, Book two ferry tickets");
    expect(spoken).not.toContain("Two seats held");
  });

  it("reads the result and no buttons once the call is complete", async () => {
    const spoken = await read("complete");
    expect(spoken).toContain("Two seats held");
    expect(spoken.join(" ")).not.toContain("button,");
  });
});
