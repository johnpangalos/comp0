import { useRef, type ComponentProps, type ReactNode } from "react";
import { dataAttr, useComposedRefs } from "@comp0/core";
import { useSeededLabel } from "../internal/collection-pass.js";
import { useHydratedText, useHydrationRepair } from "../internal/hydration-repair.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";
import { useOptionalSelectContext } from "./select-shared.js";

function ignoreFocus() {
  // The value takes no focus.
}

export type SelectValueProps = ComponentProps<"span"> &
  AsProp & {
    value?: ReactNode;
    placeholder?: ReactNode;
  };

export function SelectValue({ as, value, placeholder, ref, ...props }: SelectValueProps) {
  const select = useOptionalSelectContext();
  const seeded = useSeededLabel(select?.seed, select?.selectedKey);
  const resolvedValue = value ?? select?.selectedText ?? seeded;
  const isPlaceholder = resolvedValue === undefined || resolvedValue === "";
  const content = isPlaceholder ? placeholder : resolvedValue;

  // With options inside a Suspense boundary the server and the hydration render can disagree:
  // either one may not have reached the selected option yet. A server label the client does not
  // know stays on screen until the option registers; one only the client knows is written.
  const elementRef = useRef<HTMLSpanElement>(null);
  const composedRef = useComposedRefs(ref, elementRef);
  const known = value === undefined && !isPlaceholder;
  useHydratedText(elementRef, known ? content : undefined);
  useHydrationRepair(elementRef, { "data-placeholder": known ? null : undefined }, ignoreFocus);

  const Part = partElement(as, "span");
  return (
    <Part
      data-comp0="select-value"
      suppressHydrationWarning={value === undefined}
      {...props}
      ref={composedRef}
      data-placeholder={dataAttr(isPlaceholder)}
    >
      {content}
    </Part>
  );
}
