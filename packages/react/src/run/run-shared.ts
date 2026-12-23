import { createRequiredContext } from "../internal/context.js";

export type RunStatus = "running" | "complete" | "error" | "stopped";

type RunContextValue = { status: RunStatus };

export const [RunContext, useRunContext] = createRequiredContext<RunContextValue>("Run");
