import { type ComponentProps, type FocusEvent } from "react";
import { dataAttr } from "@comp0/core";
import { Button, type ButtonProps } from "../button/Button.js";
import { useFocusHandoff } from "../internal/focus-handoff.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useToolCallContext } from "./tool-call-shared.js";

export type ToolCallDecisionProps = ComponentProps<"div"> & AsProp;

/** Holds the approve and deny buttons. It renders only while the call waits for approval. */
export function ToolCallDecision(props: ToolCallDecisionProps) {
  const { status } = useToolCallContext("ToolCallDecision");
  if (status !== "approval") return null;
  return <Decision {...props} />;
}

type DecisionProps = ToolCallDecisionProps;

function Decision({ as, onFocus, onBlur, ...props }: DecisionProps) {
  const { rootRef } = useToolCallContext("ToolCallDecision");
  const handoff = useFocusHandoff(() => rootRef.current?.focus());

  const Part = partElement(as, "div");
  return (
    <Part
      data-comp0="tool-call-decision"
      {...props}
      onFocus={(event: FocusEvent<HTMLDivElement>) => {
        onFocus?.(event);
        handoff.onFocus(event);
      }}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        onBlur?.(event);
        handoff.onBlur(event);
      }}
    />
  );
}

export type ToolCallApproveProps = Omit<ButtonProps, "command" | "commandfor" | "pending">;

/** Lets the call run. It describes itself with the call's title. */
export function ToolCallApprove({ onClick, ...props }: ToolCallApproveProps) {
  const { titleId, deciding, decide } = useToolCallContext("ToolCallApprove");
  return (
    <Button
      data-comp0="tool-call-approve"
      aria-describedby={titleId}
      {...props}
      // Not `disabled`, which would drop focus while the decision is being sent.
      aria-disabled={deciding !== null || undefined}
      data-pending={dataAttr(deciding === "approve")}
      onClick={(event) => {
        if (deciding !== null) return;
        onClick?.(event);
        if (!event.defaultPrevented) decide("approve");
      }}
    />
  );
}

export type ToolCallDenyProps = Omit<ButtonProps, "command" | "commandfor" | "pending">;

/** Refuses the call. It describes itself with the call's title. */
export function ToolCallDeny({ onClick, ...props }: ToolCallDenyProps) {
  const { titleId, deciding, decide } = useToolCallContext("ToolCallDeny");
  return (
    <Button
      data-comp0="tool-call-deny"
      aria-describedby={titleId}
      {...props}
      aria-disabled={deciding !== null || undefined}
      data-pending={dataAttr(deciding === "deny")}
      onClick={(event) => {
        if (deciding !== null) return;
        onClick?.(event);
        if (!event.defaultPrevented) decide("deny");
      }}
    />
  );
}
