import { type Collection } from "@comp0/core";
import { createRequiredContext } from "../internal/context.js";
import { type ValueStore } from "../internal/value-store.js";

export type CitationSource = {
  value: string;
  title: string;
};

export type CitationEntry = {
  position: number;
  title: string;
};

export type CitationsContextValue = {
  baseId: string;
  /** Registered sources in document order. */
  sources: ValueStore<ReadonlyMap<string, CitationEntry>>;
  /** The document-order registry every Source joins. */
  collection: Collection;
};

export const [CitationsContext, useCitationsContext] =
  createRequiredContext<CitationsContextValue>("Citations");

export const sourceId = (baseId: string, value: string) => `${baseId}-source-${value}`;
