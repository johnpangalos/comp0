import { useEventCallback } from "@comp0/core";
import { useSelectionState } from "../internal/selection.js";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { type RootProps, rootElement } from "../internal/polymorphic.js";
import {
  createTextAnchor,
  paintRanges,
  rangesAtPoint,
  revealRange,
  selectionAnchor,
  textareaSourceOffset,
  textRangeResolver,
} from "./text-review-range.js";
import {
  TextReviewContext,
  type TextReviewAnchor,
  type TextReviewAnnotation,
} from "./text-review-shared.js";

export type TextReviewProps<T extends string = string> = RootProps<{
  /** Annotations the host stores. Anchors are compared by content, so an inline array is fine. */
  annotations: readonly TextReviewAnnotation[];
  /** Selected or initially selected annotation value; "" means none. */
  value?: T | "" | undefined;
  defaultValue?: NoInfer<T> | "" | undefined;
  onChange?: ((value: T | "") => void) | undefined;
  /** Receives a serializable anchor. The host chooses how to store or annotate it. */
  onCreate?: ((anchor: TextReviewAnchor) => void) | undefined;
  children?: ReactNode | undefined;
}>;

export function TextReview<T extends string = string>({
  value: valueProp,
  defaultValue = "",
  onChange,
  onCreate,
  annotations,
  children,
  as,
  ...props
}: TextReviewProps<T>) {
  const {
    value,
    change: setValue,
    selection: active,
  } = useSelectionState<string>({
    value: valueProp,
    defaultValue,
    onChange: onChange as ((value: string) => void) | undefined,
  });
  const [content, setContent] = useState<HTMLElement | null>(null);
  const [text, setText] = useState("");
  const [revision, setRevision] = useState(0);
  const [selection, setSelection] = useState<TextReviewAnchor | null>(null);
  const ranges = useRef(new Map<string, Range>());
  const highlights = useRef<ReturnType<typeof paintRanges>>(undefined);
  // The annotations as a string so a new array with the same anchors does not repaint.
  const anchors = JSON.stringify(annotations);

  // Follow the passage: its text, markup replacements, and the user's selection.
  useLayoutEffect(() => {
    if (!content) return;
    const document = content.ownerDocument;

    function refresh() {
      if (!content) return;
      const next = content.textContent ?? "";
      setText(next);
      setSelection((current) => {
        if (current && next.slice(current.start, current.end) !== current.exact) return null;
        return current;
      });
    }

    refresh();
    // Attaching a passage already resolves the ranges through the content dependency.
    // Later markup changes need a new range even when the text stayed the same.
    const observer = new MutationObserver(() => {
      refresh();
      setRevision((current) => current + 1);
    });
    observer.observe(content, { subtree: true, childList: true, characterData: true });

    function onSelectionChange() {
      if (!content) return;
      const nativeSelection = document.getSelection();
      if (!nativeSelection) return;
      const anchor = selectionAnchor(content, nativeSelection);
      if (anchor !== undefined) setSelection(anchor);
    }
    document.addEventListener("selectionchange", onSelectionChange);
    return () => {
      observer.disconnect();
      document.removeEventListener("selectionchange", onSelectionChange);
    };
  }, [content]);

  // Resolve each anchor to a DOM range. Selecting an annotation does not walk the text again.
  useLayoutEffect(() => {
    if (!content) return;
    const resolve = textRangeResolver(content, content.textContent ?? "");
    const next = new Map<string, Range>();
    for (const { value: id, anchor } of JSON.parse(anchors) as TextReviewAnnotation[]) {
      const range = resolve(anchor);
      if (range) next.set(id, range);
    }
    ranges.current = next;
    const painted = paintRanges(content.ownerDocument, next);
    highlights.current = painted;
    return () => {
      painted?.clear();
      highlights.current = undefined;
      next.clear();
    };
  }, [content, anchors, revision]);

  useLayoutEffect(() => {
    highlights.current?.select(value);
  }, [content, anchors, revision, value]);

  const activate = (id: string, reveal: boolean) => {
    const range = ranges.current.get(id);
    if (reveal && range) revealRange(range);
    setValue(id);
  };

  const activateAt = useEventCallback((x: number, y: number) => {
    if (!content || content.ownerDocument.getSelection()?.isCollapsed === false) return;
    const candidates = rangesAtPoint(content, x, y);
    const hit = (range: Range) =>
      (!candidates || candidates.has(range)) &&
      Array.from(range.getClientRects()).some(
        (rect) => rect.left <= x && x <= rect.right && rect.top <= y && y <= rect.bottom,
      );
    const current = ranges.current.get(value);
    if (current && hit(current)) return;
    for (const [id, range] of Array.from(ranges.current).reverse()) {
      if (hit(range)) {
        activate(id, false);
        return;
      }
    }
  });

  const Root = rootElement(as);
  return (
    <TextReviewContext
      value={{
        selection: active,
        text: content ? text : "",
        canAdd: Boolean(content && selection && onCreate),
        setContent,
        select: (id) => activate(id, true),
        selectOffsets(start, end) {
          setSelection(
            createTextAnchor(
              text,
              textareaSourceOffset(text, start),
              textareaSourceOffset(text, end),
            ),
          );
        },
        add() {
          if (!selection || !onCreate) return;
          const currentText = content?.textContent ?? "";
          if (currentText.slice(selection.start, selection.end) !== selection.exact) return;
          onCreate(selection);
          const nativeSelection = content?.ownerDocument.getSelection();
          if (content?.contains(nativeSelection?.anchorNode ?? null))
            nativeSelection?.removeAllRanges();
          setSelection(null);
        },
        activateAt,
      }}
    >
      <Root data-comp0="text-review" {...props}>
        {children}
      </Root>
    </TextReviewContext>
  );
}
