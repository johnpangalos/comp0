import { type PointerEvent, type RefObject } from "react";
import { createRequiredContext } from "../internal/context.js";
import { type ValueStore } from "../internal/value-store.js";

export type FloatingPanelPosition = {
  x: number;
  y: number;
};

export type FloatingPanelSize = {
  width: number;
  height: number;
};

type FloatingPanelRegistration = {
  open: boolean;
  surface: HTMLElement | null;
  trigger: HTMLElement | null;
};

export type FloatingPanelGroupContextValue = {
  boundary: RefObject<HTMLElement | null> | undefined;
  /** Open panels from back to front. Each surface subscribes to its own place. */
  stack: ValueStore<readonly string[]>;
  activate: (id: string, focused?: HTMLElement | null) => void;
  register: (id: string, registration: FloatingPanelRegistration) => void;
  unregister: (id: string) => void;
  /** Runs after the commit that opened the panel; panels opened together leave it to the last. */
  requestFocus: (focus: () => void) => void;
};

export type FloatingPanelContextValue = {
  announcement: string;
  contentId: string;
  moving: boolean;
  open: boolean;
  position: FloatingPanelPosition | null;
  boundary: RefObject<HTMLElement | null> | undefined;
  resizing: boolean;
  size: FloatingPanelSize | null;
  surfaceRef: RefObject<HTMLDivElement | null>;
  titleId: string;
  triggerId: string;
  activate: (focused?: HTMLElement | null) => void;
  cancelPointerMove: (event: PointerEvent<HTMLElement>) => void;
  continuePointerMove: (event: PointerEvent<HTMLElement>) => void;
  finishPointerMove: (event: PointerEvent<HTMLElement>) => void;
  getPosition: () => FloatingPanelPosition | undefined;
  measure: () => DOMRect | undefined;
  moveBy: (x: number, y: number) => void;
  requestClose: () => void;
  setMoving: (moving: boolean) => void;
  setOpen: (open: boolean) => void;
  setPosition: (position: FloatingPanelPosition) => void;
  setResizing: (resizing: boolean) => void;
  setSize: (size: FloatingPanelSize) => void;
  setSurfaceElement: (element: HTMLDivElement | null) => void;
  setTriggerElement: (element: HTMLElement | null) => void;
  startPointerMove: (
    event: PointerEvent<HTMLElement>,
    position?: FloatingPanelPosition | undefined,
  ) => void;
  panelId: string;
  announce: (message: string) => void;
};

export const [FloatingPanelGroupContext, useFloatingPanelGroupContext] =
  createRequiredContext<FloatingPanelGroupContextValue>("FloatingPanelGroup");
export const [FloatingPanelContext, useFloatingPanelContext] =
  createRequiredContext<FloatingPanelContextValue>("FloatingPanel");
