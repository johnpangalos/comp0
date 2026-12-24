import { type Collection, type CollectionItem } from "@comp0/core";
import { createRequiredContext } from "../internal/context.js";
import { type Selection } from "../internal/selection.js";

/** A focus stop of the navigation: a top-level trigger or a link, in the row or inside a panel. */
export type NavigationStop = CollectionItem & {
  kind: "trigger" | "link";
  /** The item value of the open panel a link sits in; undefined for the top-level row. */
  panel: string | undefined;
  /** The item value a trigger opens. */
  value: string | undefined;
};

export type NavigationMenuContextValue = {
  /** The open item; each item subscribes to its own answer. */
  selection: Selection;
  open: (value: string) => void;
  close: () => void;
  scheduleOpen: (value: string, trigger: HTMLElement) => void;
  cancelOpen: () => void;
  /** The document-order registry of every trigger and link. */
  stops: Collection<NavigationStop>;
};

export const [NavigationMenuContext, useNavigationMenuContext] =
  createRequiredContext<NavigationMenuContextValue>("NavigationMenu");

export type NavigationMenuItemContextValue = {
  value: string;
  open: boolean;
  triggerId: string;
  panelId: string;
};

export const [NavigationMenuItemContext, useNavigationMenuItemContext] =
  createRequiredContext<NavigationMenuItemContextValue>("NavigationMenuItem");

/** Provided by NavigationMenuPanel so links know which panel they belong to. */
export const [NavigationMenuPanelContext, , useOptionalNavigationMenuPanelContext] =
  createRequiredContext<{ value: string }>("NavigationMenuPanel");

/**
 * Whether keyboard focus sits inside an open panel of the navigation `from`
 * belongs to (the nav itself or any descendant). Hover handlers use it so a
 * pointer never swaps or dismisses a panel someone is working in.
 */
export function focusIsInOpenPanel(from: Element) {
  const menu = from.closest('[data-comp0="navigation-menu"]');
  const focused = (from.getRootNode() as Document | ShadowRoot).activeElement;
  if (!menu || !focused) return false;
  const panels = menu.querySelectorAll('[data-comp0="navigation-menu-panel"][data-open]');
  return [...panels].some((panel) => panel.contains(focused));
}

/** A finger or pen: it has no hover, so its enter and leave say nothing about intent. */
export function isDirectPointer(event: { pointerType: string }) {
  return event.pointerType === "touch" || event.pointerType === "pen";
}
