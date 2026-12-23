import { useSelectionState } from "../internal/selection.js";
import { type ReactNode } from "react";
import { type RootProps, rootElement } from "../internal/polymorphic.js";
import { type ImageReviewAnnotation } from "./image-review-model.js";
import { ImageReviewContext } from "./image-review-shared.js";

export type ImageReviewProps<T extends string = string> = RootProps<{
  children?: ReactNode | undefined;
  /** Selected or initially selected annotation identifier; "" means none. */
  value?: T | "" | undefined;
  defaultValue?: NoInfer<T> | "" | undefined;
  onChange?: ((value: T | "") => void) | undefined;
  /** Omit to browse existing annotations without creating new ones. */
  mode?: ImageReviewAnnotation["kind"] | undefined;
  /** Reports geometry so the host can collect a comment and save the annotation. */
  onCreate?: ((annotation: ImageReviewAnnotation) => void) | undefined;
}>;

export function ImageReview<T extends string = string>({
  as,
  children,
  value,
  defaultValue = "",
  onChange,
  mode,
  onCreate,
  ...props
}: ImageReviewProps<T>) {
  const { selection, change: setSelected } = useSelectionState<string>({
    value,
    defaultValue,
    onChange: onChange as ((value: string) => void) | undefined,
  });
  const Root = rootElement(as);

  return (
    <ImageReviewContext value={{ selection, setValue: setSelected, mode, onCreate }}>
      <Root data-comp0="image-review" {...props}>
        {children}
      </Root>
    </ImageReviewContext>
  );
}
