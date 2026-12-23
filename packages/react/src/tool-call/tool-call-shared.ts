import type { RefObject } from "react";
import { createRequiredContext } from "../internal/context.js";

export type ToolCallStatus = "streaming" | "approval" | "running" | "complete" | "error" | "denied";

export type ToolCallChoice = "approve" | "deny";

type ToolCallContextValue = {
  status: ToolCallStatus;
  titleId: string;
  rootRef: RefObject<HTMLDivElement | null>;
  /** The choice whose handler is still settling. */
  deciding: ToolCallChoice | null;
  decide: (choice: ToolCallChoice) => void;
};

export const [ToolCallContext, useToolCallContext] =
  createRequiredContext<ToolCallContextValue>("ToolCall");
