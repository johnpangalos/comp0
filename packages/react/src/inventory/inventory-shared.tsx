import { type ValueStore } from "../internal/value-store.js";
import { FOCUSABLE_SELECTOR } from "../internal/focusable.js";
import { createRequiredContext } from "../internal/context.js";
import { type InventoryInteraction, type InventoryLayoutEntry } from "./inventory-layout.js";
import { type InventoryKeyboard } from "./use-inventory-keyboard.js";
import { type useInventoryPointer } from "./use-inventory-pointer.js";

export type InventoryContextValue = {
  activeValue: string;
  columns: number;
  focus: ValueStore<string>;
  interaction: InventoryInteraction | "";
  entries: ReadonlyMap<string, InventoryLayoutEntry>;
  previewEntry: InventoryLayoutEntry | null;
  previewInvalid: boolean;
  rows: number;

  keyboard: InventoryKeyboard;
  pointer: ReturnType<typeof useInventoryPointer>;
};

export type InventoryItemContextValue = {
  label: string;
  value: string;
};

export const [InventoryContext, useInventoryContext, useOptionalInventoryContext] =
  createRequiredContext<InventoryContextValue>("Inventory");
export const [InventoryItemContext, useInventoryItemContext, useOptionalInventoryItemContext] =
  createRequiredContext<InventoryItemContextValue>("InventoryItem");

export function inventoryItemFocusables(item: HTMLLIElement) {
  return [...item.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
    (element) => !element.matches(":disabled"),
  );
}
