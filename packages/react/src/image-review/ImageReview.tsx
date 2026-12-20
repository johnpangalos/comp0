import { useSelectionState } from "../internal/selection.js";
import { type ReactNode } from "react";
import { type RootProps, rootElement } from "../internal/polymorphic.js";
import { type ImageReviewAnnotation } from "./image-review-model.js";
import { ImageReviewContext } from "./image-review-shared.js";

export type ImageReviewProps = RootProps<{
  children?: ReactNode | undefined;
  /** Selected or initially selected annotation identifier. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onChange?: ((value: string | null) => void) | undefined;
  /** Omit to browse existing annotations without creating new ones. */
  mode?: ImageReviewAnnotation["kind"] | undefined;
  /** Reports geometry so the host can collect a comment and save the annotation. */
  onCreate?: ((annotation: ImageReviewAnnotation) => void) | undefined;
}>;

export function ImageReview({
  as,
  children,
  value,
  defaultValue = null,
  onChange,
  mode,
  onCreate,
  ...props
}: ImageReviewProps) {
  const { selection, change: setSelected } = useSelectionState({ value, defaultValue, onChange });
  const Root = rootElement(as);

  return (
    <ImageReviewContext value={{ selection, setValue: setSelected, mode, onCreate }}>
      <Root data-comp0="image-review" {...props}>
        {children}
      </Root>
    </ImageReviewContext>
  );
}
