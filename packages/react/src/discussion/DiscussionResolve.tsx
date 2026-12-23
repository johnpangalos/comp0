import { Button, type ButtonProps } from "../button/Button.js";
import { useFocusHandoff } from "../internal/focus-handoff.js";
import { useDiscussionContext } from "./discussion-shared.js";

type ToggleProps = Omit<ButtonProps, "command" | "commandfor" | "pending">;

function ResolveToggle({ resolves, onClick, ...props }: ToggleProps & { resolves: boolean }) {
  const { setResolved, focusAfterResolve } = useDiscussionContext("DiscussionResolve");
  const handoff = useFocusHandoff(focusAfterResolve);
  return (
    <Button
      {...props}
      data-comp0={resolves ? "discussion-resolve" : "discussion-reopen"}
      onFocus={(event) => {
        props.onFocus?.(event);
        handoff.onFocus(event);
      }}
      onBlur={(event) => {
        props.onBlur?.(event);
        handoff.onBlur(event);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setResolved(resolves);
      }}
    />
  );
}

export type DiscussionResolveProps = Omit<ButtonProps, "command" | "commandfor" | "pending">;

/** Resolves the discussion. It renders only while the discussion is unresolved. */
export function DiscussionResolve(props: DiscussionResolveProps) {
  const { resolved } = useDiscussionContext("DiscussionResolve");
  if (resolved) return null;
  return <ResolveToggle {...props} resolves />;
}

export type DiscussionReopenProps = Omit<ButtonProps, "command" | "commandfor" | "pending">;

/** Reopens the discussion. It renders only while the discussion is resolved. */
export function DiscussionReopen(props: DiscussionReopenProps) {
  const { resolved } = useDiscussionContext("DiscussionReopen");
  if (!resolved) return null;
  return <ResolveToggle {...props} resolves={false} />;
}
