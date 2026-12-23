import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { dataAttr, useComposedRefs, useControllableState } from "@comp0/core";
import { useWarnOnce, type Warn } from "../internal/dev.js";
import { mayMoveFocus, useBusy } from "../internal/busy.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { PaginationContext } from "./pagination-shared.js";

export type PaginationRangeEntry = number | "start-ellipsis" | "end-ellipsis";

/** The computed page range a function child maps into page controls and ellipses. */
export type PaginationData = {
  value: number;
  pages: PaginationRangeEntry[];
  totalPages: number;
};

export type PaginationProps = Omit<
  ComponentProps<"nav">,
  "children" | "defaultValue" | "onChange"
> &
  AsProp & {
    /** Controlled current page, starting at 1. */
    value?: number | undefined;
    /** Initial page when uncontrolled. */
    defaultValue?: number | undefined;
    totalPages: number;
    siblingCount?: number | undefined;
    boundaryCount?: number | undefined;
    onChange?: ((value: number) => void) | undefined;
    /** Page controls, or a function that maps the computed page range into them. */
    children?: ReactNode | ((data: PaginationData) => ReactNode);
  };

export function Pagination({
  as,
  "aria-label": ariaLabel = "Pagination",
  boundaryCount: boundaryCountProp = 1,
  children,
  defaultValue = 1,
  onChange,
  value,
  siblingCount: siblingCountProp = 1,
  totalPages: totalPagesProp,
  ref,
  onFocus,
  onBlur,
  ...props
}: PaginationProps) {
  const warn = useWarnOnce();
  const totalPages = validCount(warn, "totalPages", totalPagesProp, 1, 1);
  const siblingCount = validCount(warn, "siblingCount", siblingCountProp, 0, 1);
  const boundaryCount = validCount(warn, "boundaryCount", boundaryCountProp, 0, 1);

  const [unclampedPage, setUnclampedPage] = useControllableState({
    value,
    defaultValue,
    onChange,
  });
  const page = Math.min(totalPages, Math.max(1, Math.trunc(unclampedPage)));
  const rootRef = useRef<HTMLElement | null>(null);
  const lastFocused = useRef<HTMLElement | null>(null);
  const composedRef = useComposedRefs(ref, rootRef);
  const busy = useBusy();
  useLayoutEffect(() => {
    const previous = lastFocused.current;
    const root = rootRef.current;
    if (!previous || !root || !mayMoveFocus(busy)) return;
    const active = root.ownerDocument.activeElement;
    if (active !== previous && active !== root.ownerDocument.body) return;
    if (root.contains(previous) && !previous.matches(":disabled, [aria-disabled='true']")) return;
    root
      .querySelector<HTMLElement>(
        '[aria-current="page"]:not(:disabled):not([aria-disabled="true"])',
      )
      ?.focus();
  }, [page, busy]);
  const visibleSlots = boundaryCount * 2 + siblingCount * 2 + 3;
  const pages: PaginationRangeEntry[] = [];

  if (totalPages <= visibleSlots) {
    for (let current = 1; current <= totalPages; current += 1) pages.push(current);
  } else {
    const leftSibling = Math.max(page - siblingCount, boundaryCount + 2);
    const rightSibling = Math.min(page + siblingCount, totalPages - boundaryCount - 1);

    for (let current = 1; current <= boundaryCount; current += 1) pages.push(current);

    if (leftSibling > boundaryCount + 2) pages.push("start-ellipsis");
    else if (leftSibling === boundaryCount + 2) pages.push(boundaryCount + 1);

    for (let current = leftSibling; current <= rightSibling; current += 1) pages.push(current);

    if (rightSibling < totalPages - boundaryCount - 1) pages.push("end-ellipsis");
    else if (rightSibling === totalPages - boundaryCount - 1) {
      pages.push(totalPages - boundaryCount);
    }

    const lastBoundary = Math.max(totalPages - boundaryCount + 1, boundaryCount + 1);
    for (let current = lastBoundary; current <= totalPages; current += 1) pages.push(current);
  }

  let content: ReactNode;
  if (typeof children === "function") content = children({ value: page, pages, totalPages });
  else content = children;

  const Part = partElement(as, "nav");
  return (
    <PaginationContext
      value={{
        value: page,
        totalPages,
        setValue(nextPage) {
          setUnclampedPage(Math.min(totalPages, Math.max(1, nextPage)));
        },
      }}
    >
      <Part
        data-comp0="pagination"
        {...props}
        ref={composedRef}
        onFocus={(event) => {
          onFocus?.(event);
          if (event.target instanceof HTMLElement) lastFocused.current = event.target;
        }}
        onBlur={(event) => {
          onBlur?.(event);
          const next = event.relatedTarget;
          if (
            next &&
            next !== event.currentTarget.ownerDocument.body &&
            !event.currentTarget.contains(next)
          ) {
            lastFocused.current = null;
          }
          const previous = lastFocused.current;
          queueMicrotask(() => {
            if (
              previous &&
              lastFocused.current === previous &&
              previous.isConnected &&
              !previous.matches(":disabled, [aria-disabled='true']") &&
              previous.ownerDocument.activeElement !== previous
            )
              lastFocused.current = null;
          });
        }}
        aria-label={ariaLabel}
        data-page={page}
        data-first={dataAttr(page === 1)}
        data-last={dataAttr(page === totalPages)}
      >
        {content}
      </Part>
    </PaginationContext>
  );
}

function validCount(warn: Warn, name: string, count: number, minimum: number, fallback: number) {
  if (Number.isInteger(count) && count >= minimum) return count;
  const kind = minimum > 0 ? "a positive" : "a non-negative";
  warn(
    `Pagination:${name}:${count}`,
    `Pagination ${name} must be ${kind} integer; received ${count}. Using ${fallback}.`,
  );
  return fallback;
}
