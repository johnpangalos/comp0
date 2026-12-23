import { type ComponentProps } from "react";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { RunContext, useRunContext, type RunStatus } from "./run-shared.js";

export type RunProps = ComponentProps<"div"> &
  AsProp & {
    /** Where the whole task stands. */
    status: RunStatus;
  };

/**
 * A longer task someone else is doing, such as an agent, shown step by step. It is
 * read-only; use Steps for a sequence the person moves through. Name it with
 * `aria-label` or `aria-labelledby`.
 */
export function Run({ as, status, ...props }: RunProps) {
  const Part = partElement(as, "div");
  return (
    <RunContext value={{ status }}>
      <Part data-comp0="run" {...props} role={props.role ?? "group"} data-status={status} />
    </RunContext>
  );
}

export type RunListProps = ComponentProps<"ol"> & AsProp;

/** The steps in order. Put another RunList inside a RunStep for its sub-steps. */
export function RunList({ as, ...props }: RunListProps) {
  useRunContext("RunList");
  const Part = partElement(as, "ol");
  return <Part data-comp0="run-list" {...props} />;
}

export type RunStepProps = ComponentProps<"li"> &
  AsProp & {
    status: "pending" | "running" | "complete" | "error" | "skipped";
  };

/** One step. Say its status in words inside, not only with an icon or a color. */
export function RunStep({ as, status, ...props }: RunStepProps) {
  useRunContext("RunStep");
  const Part = partElement(as, "li");
  return <Part data-comp0="run-step" {...props} data-status={status} />;
}
