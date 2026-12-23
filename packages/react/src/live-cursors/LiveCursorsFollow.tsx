import { Button, type ButtonProps } from "../button/Button.js";
import { useLiveCursorsContext } from "./live-cursors-shared.js";

export type LiveCursorsFollowProps = Omit<
  ButtonProps,
  "command" | "commandfor" | "pending" | "value"
> & {
  /** The person to go to. */
  value: string;
};

/**
 * Goes to where someone is working: their selected text, or their pointer. It scrolls
 * there and moves focus, so keyboard and screen reader users can join them. Render it
 * only for people with a known position; without one it does nothing.
 */
export function LiveCursorsFollow({ value, onClick, ...props }: LiveCursorsFollowProps) {
  const { follow } = useLiveCursorsContext("LiveCursorsFollow");
  return (
    <Button
      data-comp0="live-cursors-follow"
      {...props}
      data-value={value}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) follow(value);
      }}
    />
  );
}
