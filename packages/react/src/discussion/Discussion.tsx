import { useId, useRef, type ComponentProps, type FocusEvent, type MouseEvent } from "react";
import { dataAttr, useComposedRefs, useControllableState } from "@comp0/core";
import { disabledProps } from "../internal/disabled.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import {
  DiscussionContext,
  useDiscussionContext,
  useOptionalDiscussionListContext,
} from "./discussion-shared.js";

export type DiscussionProps = ComponentProps<"div"> &
  AsProp & {
    /** Whether the replies show. */
    open?: boolean | undefined;
    /** Defaults to true, or to false for a discussion that starts resolved. */
    defaultOpen?: boolean | undefined;
    onOpenChange?: ((open: boolean) => void) | undefined;
    resolved?: boolean | undefined;
    defaultResolved?: boolean | undefined;
    /** Called when a person resolves or reopens the discussion. */
    onResolvedChange?: ((resolved: boolean) => void) | undefined;
  };

/**
 * One comment thread. Resolving it folds the replies and reopening shows them again.
 * Name it with `aria-label` or `aria-labelledby`, for example after the passage it is
 * about. New replies are not announced on their own, so other people's typing never
 * interrupts; use Presence or a Status when an announcement is wanted.
 */
export function Discussion({
  as,
  open: openProp,
  defaultOpen,
  onOpenChange,
  resolved: resolvedProp,
  defaultResolved = false,
  onResolvedChange,
  onFocus,
  onBlur,
  ref,
  ...props
}: DiscussionProps) {
  const key = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const list = useOptionalDiscussionListContext();
  const [resolved, changeResolved] = useControllableState({
    value: resolvedProp,
    defaultValue: defaultResolved,
    onChange: onResolvedChange,
  });
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen ?? !(resolvedProp ?? defaultResolved),
    onChange: onOpenChange,
  });

  const register = (element: HTMLElement | null) => {
    if (!element) return;
    list?.collection.register({ key, textValue: "", element });
    return () => {
      list?.collection.unregister(key, element);
    };
  };
  const composedRef = useComposedRefs<HTMLDivElement>(ref, rootRef, register);

  const context = {
    open,
    setOpen,
    resolved,
    repliesId: `${key}-replies`,
    rootRef,
    setResolved(next: boolean) {
      changeResolved(next);
      setOpen(!next);
    },
    focusAfterResolve() {
      const root = rootRef.current;
      if (!root) return;
      // The button that undoes the change comes first. It may be inside folded replies.
      for (const part of ["discussion-reopen", "discussion-resolve", "discussion-trigger"]) {
        const candidate = root.querySelector<HTMLElement>(`[data-comp0=${part}]`);
        candidate?.focus();
        if (candidate && root.ownerDocument.activeElement === candidate) return;
      }
      root.focus();
    },
  };

  const Part = partElement(as, "div");
  return (
    <DiscussionContext value={context}>
      <Part
        data-comp0="discussion"
        tabIndex={-1}
        {...props}
        ref={composedRef}
        role={props.role ?? "group"}
        data-open={dataAttr(open)}
        data-resolved={dataAttr(resolved)}
        onFocus={(event: FocusEvent<HTMLDivElement>) => {
          onFocus?.(event);
          list?.recovery.onFocus(event);
        }}
        onBlur={(event: FocusEvent<HTMLDivElement>) => {
          onBlur?.(event);
          list?.recovery.onBlur(event);
        }}
      />
    </DiscussionContext>
  );
}

export type DiscussionCommentProps = ComponentProps<"article"> & AsProp;

/** One comment. Show its author and time as visible text inside. */
export function DiscussionComment({ as, ...props }: DiscussionCommentProps) {
  useDiscussionContext("DiscussionComment");
  const Part = partElement(as, "article");
  return <Part data-comp0="discussion-comment" {...props} />;
}

export type DiscussionTriggerProps = ComponentProps<"button"> & AsProp;

/** Shows and hides the replies. */
export function DiscussionTrigger({
  as,
  type,
  disabled,
  onClick,
  onKeyDown,
  ...props
}: DiscussionTriggerProps) {
  const { open, setOpen, repliesId } = useDiscussionContext("DiscussionTrigger");
  const native = as === undefined || as === "button";

  const Part = partElement(as, "button");
  return (
    <Part
      {...props}
      data-comp0="discussion-trigger"
      type={native ? (type ?? "button") : undefined}
      aria-expanded={open}
      aria-controls={repliesId}
      data-open={dataAttr(open)}
      {...disabledProps<HTMLButtonElement>(disabled, {
        native,
        onKeyDown,
        onClick(event: MouseEvent<HTMLButtonElement>) {
          onClick?.(event);
          if (!event.defaultPrevented) setOpen(!open);
        },
      })}
    />
  );
}

export type DiscussionRepliesProps = Omit<ComponentProps<"div">, "id" | "hidden"> & AsProp;

/** The replies and the reply form. Its content stays mounted while hidden, so a draft survives. */
export function DiscussionReplies({ as, ...props }: DiscussionRepliesProps) {
  const { open, repliesId } = useDiscussionContext("DiscussionReplies");
  const Part = partElement(as, "div");
  return (
    <Part
      data-comp0="discussion-replies"
      {...props}
      id={repliesId}
      hidden={!open}
      data-open={dataAttr(open)}
    />
  );
}
