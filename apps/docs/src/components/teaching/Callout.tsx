import type { ReactNode } from "react";
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  LightBulbIcon,
} from "@heroicons/react/24/outline";
import { cn } from "./cn.js";

type CalloutProps = {
  children: ReactNode;
  title?: string | undefined;
  tone?: "info" | "tip" | "warning" | "success" | undefined;
  className?: string | undefined;
};

const tones = {
  info: {
    Icon: InformationCircleIcon,
    classes:
      "border-zinc-950 bg-white text-zinc-950 dark:border-white dark:bg-zinc-900 dark:text-white",
  },
  tip: {
    Icon: LightBulbIcon,
    classes:
      "border-teal-200 bg-teal-50 text-teal-950 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-50",
  },
  warning: {
    Icon: ExclamationTriangleIcon,
    classes:
      "border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-50",
  },
  success: {
    Icon: CheckCircleIcon,
    classes:
      "border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-50",
  },
};

export function Callout({ children, title, tone = "info", className }: CalloutProps) {
  const { Icon, classes } = tones[tone];
  return (
    <aside className={cn("flex items-start gap-3 rounded-xl border-2 p-4", classes, className)}>
      <Icon className="mt-0.5 size-5 shrink-0 sm:size-4" aria-hidden="true" />
      <div className="min-w-0 text-base/6 sm:text-sm/6">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className={title ? "mt-1" : undefined}>{children}</div>
      </div>
    </aside>
  );
}
