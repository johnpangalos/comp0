import { useSelectionState } from "../internal/selection.js";
import { type ReactNode } from "react";
import { useCollection } from "@comp0/core";
import { useFieldFeedback, useFieldIds } from "../field/field-shared.js";
import { FieldProvider } from "../field/FieldProvider.js";
import { type RootProps, rootElement } from "../internal/polymorphic.js";
import { TagGroupContext } from "./tag-shared.js";

export type TagGroupProps<T extends string = string> = RootProps<{
  children: ReactNode;
  id?: string | undefined;
  /** Controlled or initial selected tag values; omit both for no selection. */
  value?: T[] | undefined;
  defaultValue?: NoInfer<T>[] | undefined;
  onChange?: ((value: T[]) => void) | undefined;
  /** Receives a tag's value from Delete, Backspace, or a remove control. */
  onRemove?: ((value: T) => void) | undefined;
}>;

export function TagGroup<T extends string = string>({
  as,
  children,
  defaultValue,
  id,
  onChange,
  onRemove,
  value,
  ...props
}: TagGroupProps<T>) {
  const ids = useFieldIds(id);
  const collection = useCollection();
  const feedback = useFieldFeedback(children);
  const selectionEnabled =
    value !== undefined || defaultValue !== undefined || onChange !== undefined;
  const { selection, change: setSelected } = useSelectionState<string[]>({
    value,
    defaultValue: defaultValue ?? [],
    onChange: onChange as ((value: string[]) => void) | undefined,
  });
  const context = {
    selectionEnabled,
    selection,
    toggle(tagValue: string) {
      setSelected((current) => {
        if (current.includes(tagValue)) return current.filter((entry) => entry !== tagValue);
        return [...current, tagValue];
      });
    },
    remove: onRemove as ((value: string) => void) | undefined,
    collection,
  };

  const Root = rootElement(as);
  return (
    <FieldProvider value={{ ...ids, ...feedback }}>
      <TagGroupContext value={context}>
        <Root data-comp0="tag-group" {...props}>
          {children}
        </Root>
      </TagGroupContext>
    </FieldProvider>
  );
}
