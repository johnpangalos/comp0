import { type Collection, type CollectionItem } from "@comp0/core";
import { createRequiredContext } from "../internal/context.js";
import { type ValueStore } from "../internal/value-store.js";

export type ComparisonOptionItem = CollectionItem & {
  recommended: boolean;
};

export type ComparisonContextValue = {
  /** Registered options in column order, with whether each is recommended. */
  options: ValueStore<ReadonlyMap<string, boolean>>;
  /** The registry every ComparisonOption joins. */
  collection: Collection<ComparisonOptionItem>;
  /** Registers a row with the table's shared MutationObserver. */
  watchRow: (element: HTMLElement, sync: () => void) => () => void;
};

export const [ComparisonContext, useComparisonContext, useOptionalComparisonContext] =
  createRequiredContext<ComparisonContextValue>("Comparison");

export type ComparisonRowContextValue = {
  /** Whether the values in the row are not all the same. */
  differs: boolean;
};

export const [ComparisonRowContext, useComparisonRowContext] =
  createRequiredContext<ComparisonRowContextValue>("ComparisonRow");
