import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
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
  type ToolCallProps,
} from "./index.js";

function Fixture(props: Omit<ToolCallProps, "children">) {
  return (
    <ToolCall {...props}>
      <ToolCallTitle>Publish three pages</ToolCallTitle>
      <ToolCallState>{props.status}</ToolCallState>
      <ToolCallInput>pages: 3</ToolCallInput>
      <ToolCallDecision>
        <ToolCallDeny>Deny</ToolCallDeny>
        <ToolCallApprove>Approve</ToolCallApprove>
      </ToolCallDecision>
      <ToolCallOutput>Published</ToolCallOutput>
    </ToolCall>
  );
}

function Host({ result }: { result?: () => Promise<void> }) {
  const [status, setStatus] = useState<ToolCallProps["status"]>("approval");
  return (
    <>
      <Fixture
        status={status}
        onApprove={async () => {
          await result?.();
          setStatus("running");
        }}
        onDeny={() => setStatus("denied")}
      />
      <button type="button">Elsewhere</button>
    </>
  );
}

describe("tool call composition", () => {
  it("offers a decision only while approval is needed, and output only once it runs", () => {
    const { queryByRole, queryByText, getByRole, rerender } = setup(<Fixture status="streaming" />);
    const call = getByRole("group", { name: "Publish three pages" });
    expect(call.getAttribute("aria-busy")).toBe("true");
    expect(queryByRole("button")).toBeNull();
    rerender(<Fixture status="approval" />);
    expect(getByRole("button", { name: "Approve" }).getAttribute("aria-describedby")).toBe(
      getByRole("group").getAttribute("aria-labelledby"),
    );
    expect(queryByText("Published")).toBeNull();
    // An approval that arrives leaves focus alone.
    expect(document.activeElement).toBe(document.body);
    rerender(<Fixture status="complete" />);
    expect(queryByRole("button")).toBeNull();
    expect(queryByText("Published")).toBeTruthy();
    rerender(<Fixture status="denied" />);
    expect(queryByText("Published")).toBeNull();
  });

  it("moves focus to the call when a decision removes the focused button", async () => {
    const { getByRole, user } = setup(<Host />);
    act(() => getByRole("button", { name: "Deny" }).focus());
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(getByRole("group"));
    expect(getByRole("status").textContent).toBe("denied");
  });

  it("decides once while a slow handler settles, without dropping focus", async () => {
    let finish = () => {};
    const result = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const { getByRole, user } = setup(<Host result={result} />);
    const approve = getByRole("button", { name: "Approve" });
    await user.click(approve);
    await user.click(approve);
    await user.click(getByRole("button", { name: "Deny" }));
    expect(result).toHaveBeenCalledOnce();
    expect(approve.hasAttribute("data-pending")).toBe(true);
    expect(approve.getAttribute("aria-disabled")).toBe("true");

    await act(async () => finish());
    expect(getByRole("status").textContent).toBe("running");
  });

  it("leaves focus alone when the person has moved on", async () => {
    let finish = () => {};
    const result = () => new Promise<void>((resolve) => (finish = resolve));
    const { getByRole, user } = setup(<Host result={result} />);
    await user.click(getByRole("button", { name: "Approve" }));
    await user.click(getByRole("button", { name: "Elsewhere" }));
    await act(async () => finish());
    expect(document.activeElement).toBe(getByRole("button", { name: "Elsewhere" }));
  });
});
