import { useEffect, useEffectEvent, useRef, useState, type ComponentProps } from "react";
import { useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { visuallyHiddenStyle } from "../visually-hidden/visually-hidden-shared.js";
import { useRunContext } from "./run-shared.js";

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- Output represents a calculation result; this is advisory status. */

/** How long an announced text stays in the live region, which is read again if it stays. */
const clearAfter = 1000;

export type RunSummaryProps = ComponentProps<"div"> &
  AsProp & {
    /** The least time in milliseconds between two announcements. Defaults to 5000. */
    pace?: number | undefined;
  };

/**
 * One line about the whole task, such as "3 of 7 done, running tests". What it shows is
 * always current, but it is announced at a steady pace, so fast steps do not flood a
 * screen reader. The line the task ends on is announced at once.
 */
export function RunSummary({ as, pace = 5000, ref, ...props }: RunSummaryProps) {
  const { status } = useRunContext("RunSummary");
  const [announced, setAnnounced] = useState("");
  const element = useRef<HTMLDivElement>(null);
  const said = useRef<string | null>(null);
  const saidAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const settled = status !== "running";
  const summaryRef = useComposedRefs<HTMLDivElement>(ref, element);

  const announce = useEffectEvent(() => {
    timer.current = undefined;
    const text = element.current?.textContent ?? "";
    if (text === said.current) return;
    said.current = text;
    saidAt.current = Date.now();
    setAnnounced(text);
  });

  // The words come from the consumer's children, so every render may have changed them.
  useEffect(() => {
    const text = element.current?.textContent ?? "";
    // What the page already shows when it loads is read in place, not announced.
    if (said.current === null) said.current = text;
    if (text === said.current) return;
    if (settled) {
      clearTimeout(timer.current);
      announce();
      return;
    }
    const wait = Math.max(0, saidAt.current + pace - Date.now());
    if (timer.current === undefined) timer.current = setTimeout(() => announce(), wait);
  });

  useEffect(() => {
    if (announced === "") return;
    const clear = setTimeout(() => setAnnounced(""), clearAfter);
    return () => clearTimeout(clear);
  }, [announced]);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      timer.current = undefined;
    },
    [],
  );

  const Part = partElement(as, "div");
  return (
    <>
      <Part data-comp0="run-summary" {...props} ref={summaryRef} data-status={status} />
      <span data-comp0="run-announcement" role="status" style={visuallyHiddenStyle}>
        {announced}
      </span>
    </>
  );
}
