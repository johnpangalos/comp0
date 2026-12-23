import { useId, useRef, useState, type ComponentProps } from "react";
import { composeRefs, dataAttr } from "@comp0/core";
import { BusyContext, useBusy } from "../internal/busy.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useRenderedId } from "../internal/rendered-id.js";
import {
  ToolCallContext,
  useToolCallContext,
  type ToolCallChoice,
  type ToolCallStatus,
} from "./tool-call-shared.js";

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- Output represents a calculation result; this is advisory status. */

export type ToolCallProps = ComponentProps<"div"> &
  AsProp & {
    /**
     * Where the call stands. `streaming`: its input is still arriving. `approval`: it
     * waits for a person. `denied`: a person or a policy refused it, so it never ran.
     */
    status: ToolCallStatus;
    /** Approves the call. Return a promise to hold both buttons until it settles. */
    onApprove?: (() => void | Promise<void>) | undefined;
    /** Denies the call. Return a promise to hold both buttons until it settles. */
    onDeny?: (() => void | Promise<void>) | undefined;
  };

/**
 * One action an agent wants to take or took. An approval that arrives never moves
 * focus. Once the person decides, the buttons leave and focus moves to the call
 * itself, so the keyboard stays where the outcome appears. The host decides what
 * needs approval and renders it; never let a model draw its own Approve button.
 */
export function ToolCall({ as, status, onApprove, onDeny, ref, ...props }: ToolCallProps) {
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const settling = useRef(false);
  const [deciding, setDeciding] = useState<ToolCallChoice | null>(null);
  const labelledBy = useRenderedId(rootRef, titleId, props.children);
  const streaming = status === "streaming";
  const parentBusy = useBusy();

  const settle = () => {
    settling.current = false;
    setDeciding(null);
  };
  const decide = (choice: ToolCallChoice) => {
    // The ref blocks a second click that lands before the state commits.
    if (settling.current) return;
    const result = choice === "approve" ? onApprove?.() : onDeny?.();
    if (!(result instanceof Promise)) return;
    settling.current = true;
    setDeciding(choice);
    void result.finally(settle);
  };

  const Part = partElement(as, "div");
  return (
    <ToolCallContext value={{ status, titleId, rootRef, deciding, decide }}>
      <BusyContext value={streaming || parentBusy}>
        <Part
          data-comp0="tool-call"
          tabIndex={-1}
          aria-labelledby={props["aria-label"] === undefined ? labelledBy : undefined}
          {...props}
          ref={composeRefs(ref, rootRef)}
          role={props.role ?? "group"}
          aria-busy={streaming || undefined}
          data-busy={dataAttr(streaming)}
          data-status={status}
        />
      </BusyContext>
    </ToolCallContext>
  );
}

export type ToolCallTitleProps = Omit<ComponentProps<"span">, "id"> & AsProp;

/** What the agent wants to do, in words. It names the call. */
export function ToolCallTitle({ as, ...props }: ToolCallTitleProps) {
  const { titleId } = useToolCallContext("ToolCallTitle");
  const Part = partElement(as, "span");
  return <Part data-comp0="tool-call-title" {...props} id={titleId} />;
}

export type ToolCallStateProps = Omit<ComponentProps<"span">, "role"> & AsProp;

/** The call's status in words. It is a polite live region, so a new status is announced. */
export function ToolCallState({ as, ...props }: ToolCallStateProps) {
  const { status } = useToolCallContext("ToolCallState");
  const Part = partElement(as, "span");
  return <Part data-comp0="tool-call-state" {...props} role="status" data-status={status} />;
}

export type ToolCallInputProps = ComponentProps<"div"> & AsProp;

/** What will run or ran. Keep it visible while a decision is pending. */
export function ToolCallInput({ as, ...props }: ToolCallInputProps) {
  useToolCallContext("ToolCallInput");
  const Part = partElement(as, "div");
  return <Part data-comp0="tool-call-input" {...props} />;
}

export type ToolCallOutputProps = ComponentProps<"div"> & AsProp;

/** The result or the error. It renders nothing until the call runs. */
export function ToolCallOutput({ as, ...props }: ToolCallOutputProps) {
  const { status } = useToolCallContext("ToolCallOutput");
  if (status !== "running" && status !== "complete" && status !== "error") return null;

  const Part = partElement(as, "div");
  return <Part data-comp0="tool-call-output" {...props} />;
}
