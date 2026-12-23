/* oxlint-disable jsx-a11y/prefer-tag-over-role -- A passage of prose is a generic group; a fieldset is for form controls. */
import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useSelected } from "../internal/selection.js";
import { editedText, type EditReviewEdit } from "./edit-review-model.js";
import { useEditReviewContext } from "./edit-review-shared.js";

type MarkProps = { edit: EditReviewEdit };

function Mark({ edit }: MarkProps) {
  const { selection, select } = useEditReviewContext("EditReviewPassage");
  const selected = useSelected(selection, edit.value);
  const ref = useRef<HTMLSpanElement>(null);

  // Bring the change into view inside a scrolling passage only. Scrolling the page
  // could push away the button that was just focused.
  useLayoutEffect(() => {
    const mark = ref.current;
    const passage = mark?.parentElement;
    if (!selected || !mark || !passage || passage.scrollHeight <= passage.clientHeight) return;
    const box = mark.getBoundingClientRect();
    const view = passage.getBoundingClientRect();
    if (box.top < view.top || box.bottom > view.bottom) {
      passage.scrollTop += box.top - view.top - passage.clientHeight / 3;
    }
  }, [selected]);

  return (
    // A pointer shortcut; the matching EditReviewItem is the keyboard path to the same edit.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
    <span
      ref={ref}
      data-comp0="edit-review-mark"
      data-value={edit.value}
      data-selected={dataAttr(selected)}
      onClick={() => select(edit.value)}
    >
      {edit.anchor.exact !== "" && <del>{edit.anchor.exact}</del>}
      {edit.replacement !== "" && <ins>{edit.replacement}</ins>}
    </span>
  );
}

export type EditReviewPassageProps = Omit<ComponentProps<"div">, "children"> & AsProp;

/**
 * The text with its changes. Each change is a real `<del>` and `<ins>`, so the
 * difference does not depend on color. Set `white-space: pre-wrap` for text with
 * line breaks. It is a group named "Text under review"; pass `aria-label` to rename it.
 */
export function EditReviewPassage({ as, ref, ...props }: EditReviewPassageProps) {
  const { text, view, spans, setPassage } = useEditReviewContext("EditReviewPassage");
  const passageRef = useComposedRefs(ref, setPassage);

  let content: ReactNode = text;
  if (view === "result") content = editedText(text, spans);
  if (view === "markup") {
    const parts: ReactNode[] = [];
    let from = 0;
    for (const { edit, start, end } of spans) {
      if (start > from) parts.push(text.slice(from, start));
      parts.push(<Mark key={edit.value} edit={edit} />);
      from = end;
    }
    parts.push(text.slice(from));
    content = parts;
  }

  const Part = partElement(as, "div");
  return (
    <Part
      data-comp0="edit-review-passage"
      tabIndex={-1}
      // Focus lands here once every change is decided, so it needs a role and a name to be said.
      role="group"
      aria-label={props["aria-labelledby"] === undefined ? "Text under review" : undefined}
      {...props}
      ref={passageRef}
      data-view={view}
    >
      {content}
    </Part>
  );
}
