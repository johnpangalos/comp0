import { useId, type ReactNode } from "react";
import { useCollection } from "@comp0/core";
import { type RootProps, rootElement } from "../internal/polymorphic.js";
import { useCollectionSeed } from "../internal/collection-pass.js";
import { useItemSelection, useTabStopStore } from "../internal/tab-stop.js";
import { TabsContext } from "./tabs-shared.js";

export type TabsProps<T extends string = string> = RootProps<{
  value?: T | undefined;
  defaultValue?: NoInfer<T> | undefined;
  /** Receives the selected tab value rather than a DOM ChangeEvent. */
  onChange?: ((value: T) => void) | undefined;
  children?: ReactNode | undefined;
}>;

export function Tabs<T extends string = string>({
  as,
  children,
  value,
  defaultValue,
  onChange,
  ...props
}: TabsProps<T>) {
  const baseId = useId();
  const [selection, setSelected] = useItemSelection(
    {
      value,
      defaultValue: defaultValue ?? "",
      onChange: onChange as ((value: string) => void) | undefined,
    },
    true,
  );
  const collection = useCollection();
  // On the server and while hydrating, TabList collects the tabs before they render, so the
  // stop is already resolved in server HTML.
  const seed = useCollectionSeed();
  // The stop is the tab holding focus while focus is inside the list, so Shift+Tab leaves from
  // it in one press even when a controlled value rejected the arrow move that focused it, and
  // the selected tab otherwise. Registration, unregistration, and a tab's own disabled change
  // all notify the store, and each tab reads its own boolean, so a move re-renders two tabs.
  // The focus record is cleared when focus leaves the list, so it is kept across a selection
  // the owner changes while a tab holds focus.
  const tabStops = useTabStopStore(collection, seed);
  const setFocusedKey = (key: string) => {
    tabStops.focus(key, selection.get());
  };

  const Root = rootElement(as);
  return (
    <TabsContext
      value={{
        baseId,
        setSelectedKey: setSelected,
        collection,
        seed,
        tabStops,
        selection,
        setFocusedKey,
      }}
    >
      <Root data-comp0="tabs" {...props}>
        {children}
      </Root>
    </TabsContext>
  );
}
