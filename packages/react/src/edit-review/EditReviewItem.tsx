import { useId, type ComponentProps, type FocusEvent } from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { Button, type ButtonProps } from "../button/Button.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useSelected } from "../internal/selection.js";
import {
  EditReviewItemContext,
  useEditReviewContext,
  useEditReviewItemContext,
} from "./edit-review-shared.js";

export type EditReviewItemProps = ComponentProps<"div"> &
  AsProp & {
    /** Value of the edit this item decides on. */
    value: string;
  };

/**
 * One proposed change and its decision. Focusing anything inside selects the change,
 * which highlights it in the passage. It is named by its EditReviewChange; give it an
 * `aria-label` such as "Replace six with seven" to say it in words. An edit whose text
 * is gone, or that another edit covers, is `data-unavailable` and can only be rejected.
 */
export function EditReviewItem({ as, value, onFocus, onBlur, ref, ...props }: EditReviewItemProps) {
  const changeId = useId();
  const review = useEditReviewContext("EditReviewItem");
  const { collection, recovery } = review;
  const available = review.available.has(value);
  const selected = useSelected(review.selection, value);

  const register = (element: HTMLElement | null) => {
    if (!element) return;
    collection.register({ key: value, textValue: "", element });
    return () => {
      collection.unregister(value, element);
    };
  };
  const itemRef = useComposedRefs<HTMLDivElement>(ref, register);

  const Part = partElement(as, "div");
  return (
    <EditReviewItemContext value={{ value, changeId, available }}>
      <Part
        data-comp0="edit-review-item"
        tabIndex={-1}
        aria-labelledby={props["aria-label"] === undefined ? changeId : undefined}
        {...props}
        ref={itemRef}
        role={props.role ?? "group"}
        data-value={value}
        data-selected={dataAttr(selected)}
        data-unavailable={dataAttr(!available)}
        onFocus={(event: FocusEvent<HTMLDivElement>) => {
          onFocus?.(event);
          review.noteFocus(event.target);
          recovery.onFocus(event);
          review.select(value);
        }}
        onBlur={(event: FocusEvent<HTMLDivElement>) => {
          onBlur?.(event);
          recovery.onBlur(event);
        }}
      />
    </EditReviewItemContext>
  );
}

export type EditReviewChangeProps = Omit<ComponentProps<"span">, "id" | "children"> & AsProp;

/** The old and new text of the change. */
export function EditReviewChange({ as, ...props }: EditReviewChangeProps) {
  const { value, changeId } = useEditReviewItemContext("EditReviewChange");
  const edit = useEditReviewContext("EditReviewChange").edits.get(value);
  const exact = edit?.anchor.exact ?? "";
  const replacement = edit?.replacement ?? "";

  const Part = partElement(as, "span");
  return (
    <Part data-comp0="edit-review-change" {...props} id={changeId}>
      <>
        {exact !== "" && <del>{exact}</del>} {replacement !== "" && <ins>{replacement}</ins>}
      </>
    </Part>
  );
}

export type EditReviewAcceptProps = Omit<ButtonProps, "command" | "commandfor" | "pending">;

/** Accepts the change. It is disabled while the change cannot be placed. */
export function EditReviewAccept({ disabled, onClick, ...props }: EditReviewAcceptProps) {
  const { accept } = useEditReviewContext("EditReviewAccept");
  const { value, changeId, available } = useEditReviewItemContext("EditReviewAccept");
  return (
    <Button
      aria-describedby={changeId}
      {...props}
      data-comp0="edit-review-accept"
      disabled={Boolean(disabled) || !available}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) accept(value);
      }}
    />
  );
}

export type EditReviewRejectProps = Omit<ButtonProps, "command" | "commandfor" | "pending">;

/** Rejects the change and keeps the original text. */
export function EditReviewReject({ onClick, ...props }: EditReviewRejectProps) {
  const { reject } = useEditReviewContext("EditReviewReject");
  const { value, changeId } = useEditReviewItemContext("EditReviewReject");
  return (
    <Button
      aria-describedby={changeId}
      {...props}
      data-comp0="edit-review-reject"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) reject(value);
      }}
    />
  );
}
