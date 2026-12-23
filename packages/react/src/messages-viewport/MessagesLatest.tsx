import type { ReactNode } from "react";
import { Button, type ButtonProps } from "../button/Button.js";
import { useFocusHandoff } from "../internal/focus-handoff.js";
import { useMessagesFollowContext } from "./messages-viewport-shared.js";

export type MessagesLatestProps = Omit<
  ButtonProps,
  "children" | "command" | "commandfor" | "pending"
> & {
  /** The label, or a function that receives how many messages arrived since the reader left. */
  children?: ReactNode | ((unseen: number) => ReactNode);
};

/**
 * Returns to the newest message and follows again. It renders only while the reader is
 * away from the end. Place it beside MessagesViewport, not inside.
 */
export function MessagesLatest(props: MessagesLatestProps) {
  const { following } = useMessagesFollowContext("MessagesLatest");
  if (following) return null;
  return <LatestButton {...props} />;
}

type LatestButtonProps = MessagesLatestProps;

function LatestButton({ children, onClick, onFocus, onBlur, ...props }: LatestButtonProps) {
  const { unseen, showLatest, focusViewport } = useMessagesFollowContext("MessagesLatest");
  // Scrolling to the end also removes the button, which may hold focus.
  const handoff = useFocusHandoff(focusViewport);

  return (
    <Button
      data-comp0="messages-latest"
      {...props}
      onFocus={(event) => {
        onFocus?.(event);
        handoff.onFocus(event);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        handoff.onBlur(event);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) showLatest();
      }}
    >
      {typeof children === "function" ? children(unseen) : children}
    </Button>
  );
}
