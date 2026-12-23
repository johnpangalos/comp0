import type { ComponentProps } from "react";
import { cn } from "./cn.js";

export type ScrollRegionProps = ComponentProps<"div"> & { "aria-label": string };

/** A named, focusable box for content that scrolls sideways, so the keyboard can scroll it too. */
export function ScrollRegion({ className, ...props }: ScrollRegionProps) {
  return (
    // A div, not a section: the tables sit in sections of their own, one per part.
    <div
      {...props}
      className={cn(
        `
          max-w-full overflow-x-auto rounded-lg border border-zinc-950/10
          outline-none
          focus-visible:outline-2 focus-visible:outline-offset-2
          focus-visible:outline-teal-600
          dark:border-white/10
          dark:focus-visible:outline-teal-400
        `,
        className,
      )}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="region"
      // The arrow keys can only scroll what has focus.
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
    />
  );
}
