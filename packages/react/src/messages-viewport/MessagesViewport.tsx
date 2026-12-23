import {
  useEffectEvent,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type FocusEvent,
  type UIEvent,
} from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useMessagesFollowContext } from "./messages-viewport-shared.js";

/** Zoom and fractional layout leave the end a pixel or two short. */
const endTolerance = 4;

const messageSelector = "[data-comp0=message]";

function distanceToEnd(element: HTMLElement) {
  return element.scrollHeight - element.clientHeight - element.scrollTop;
}

export type MessagesViewportProps = ComponentProps<"div"> & AsProp;

/**
 * The scrolling area around Messages. It keeps the newest message in view while the
 * reader is at the end. Scrolling up, selecting text, or focusing something in an older
 * message releases it, and returning to the end follows again. Name it with
 * `aria-label`; it is a tab stop so the keyboard can scroll it.
 */
export function MessagesViewport({ as, onScroll, onFocus, ref, ...props }: MessagesViewportProps) {
  const { following, setFollowing, setUnseen, setViewport } =
    useMessagesFollowContext("MessagesViewport");
  const viewportRef = useRef<HTMLDivElement>(null);
  const lastTop = useRef(0);
  const lastSeen = useRef<Element | null>(null);
  const composedRef = useComposedRefs<HTMLDivElement>(ref, viewportRef, setViewport);

  const newestMessage = () => {
    const messages = viewportRef.current?.querySelectorAll(messageSelector);
    return messages?.[messages.length - 1] ?? null;
  };

  const release = () => {
    if (!following) return;
    lastSeen.current = newestMessage();
    setFollowing(false);
  };

  const scrollToEnd = () => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    if (distanceToEnd(viewport) > 0) viewport.scrollTop = viewport.scrollHeight;
    lastTop.current = viewport.scrollTop;
  };

  const countUnseen = () => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    // A replaced list has no place for the old message, so counting starts over.
    if (lastSeen.current && !viewport.contains(lastSeen.current))
      lastSeen.current = newestMessage();
    const seen = lastSeen.current;
    let count = 0;
    for (const message of viewport.querySelectorAll(messageSelector)) {
      const position = seen?.compareDocumentPosition(message) ?? Node.DOCUMENT_POSITION_FOLLOWING;
      if (position & Node.DOCUMENT_POSITION_FOLLOWING) count += 1;
    }
    setUnseen(count);
  };

  const contentChanged = useEffectEvent(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    if (!following) {
      countUnseen();
      return;
    }
    const selection = viewport.ownerDocument.getSelection();
    if (selection && !selection.isCollapsed && viewport.contains(selection.anchorNode)) {
      // The text being selected would move under the pointer.
      lastSeen.current = lastSeen.current ?? newestMessage();
      setFollowing(false);
      countUnseen();
      return;
    }
    scrollToEnd();
    lastSeen.current = newestMessage();
  });

  useLayoutEffect(() => {
    if (following) scrollToEnd();
  }, [following]);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    contentChanged();
    const view = viewport.ownerDocument.defaultView;
    // Images and fonts change the height without changing the DOM.
    const resize = view?.ResizeObserver && new view.ResizeObserver(() => contentChanged());
    const watchSizes = () => {
      resize?.disconnect();
      resize?.observe(viewport);
      for (const child of viewport.children) resize?.observe(child);
    };
    const mutation = new MutationObserver((records) => {
      if (records.some((record) => record.target === viewport)) watchSizes();
      contentChanged();
    });
    watchSizes();
    mutation.observe(viewport, { childList: true, subtree: true, characterData: true });
    return () => {
      mutation.disconnect();
      resize?.disconnect();
    };
  }, []);

  const Part = partElement(as, "div");
  return (
    <Part
      data-comp0="messages-viewport"
      tabIndex={0}
      {...props}
      ref={composedRef}
      role={props.role ?? "region"}
      data-following={dataAttr(following)}
      onScroll={(event: UIEvent<HTMLDivElement>) => {
        onScroll?.(event);
        const viewport = event.currentTarget;
        if (event.target !== viewport) return;
        // Content growing under a scroll event also leaves the end out of reach, so
        // only a move up counts as the reader leaving.
        const movedUp = viewport.scrollTop < lastTop.current;
        lastTop.current = viewport.scrollTop;
        if (distanceToEnd(viewport) <= endTolerance) {
          setFollowing(true);
          setUnseen(0);
        } else if (movedUp) {
          release();
        }
      }}
      onFocus={(event: FocusEvent<HTMLDivElement>) => {
        onFocus?.(event);
        const message = event.target.closest(messageSelector);
        if (message && message !== newestMessage()) release();
      }}
    />
  );
}
