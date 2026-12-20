import { useLayoutEffect, useRef, type FocusEvent, type KeyboardEvent } from "react";
import { getRovingFocusTarget } from "@comp0/core";
import { focusableWithin } from "./focusable.js";
import { writingDirection } from "./writing-direction.js";

const NESTED_COMPOSITE_SELECTOR = "[role='listbox'],[role='grid'],[role='menu']";

function rovingControlCandidates(container: HTMLElement) {
  return focusableWithin(container).filter((element) => {
    if (element.closest("[hidden]")) return false;
    const composite = element.closest(NESTED_COMPOSITE_SELECTOR);
    return !composite || !container.contains(composite);
  });
}

function setTabIndex(control: HTMLElement, value: number) {
  if (control.tabIndex !== value || !control.hasAttribute("tabindex")) control.tabIndex = value;
}

// Consumer children can change without rendering the toolbar. Cache only the
// candidates. Their DOM tabIndex remains the source of truth for the stop.
function watchControls(container: HTMLElement) {
  let controls: HTMLElement[] = [];
  let items: { key: string }[] = [];
  const observer = new MutationObserver(refresh);
  function refresh(records: MutationRecord[]) {
    const previous = new Set(controls);
    for (const record of records) {
      if (record.attributeName === "tabindex") previous.delete(record.target as HTMLElement);
    }
    controls = [];
    for (const control of rovingControlCandidates(container)) {
      if (control.closest('[aria-disabled="true"]')) setTabIndex(control, -1);
      else controls.push(control);
    }
    items = controls.map((_, index) => ({ key: String(index) }));
    const focused = container.ownerDocument.activeElement;
    const stop =
      controls.find((control) => control === focused) ??
      controls.find((control) => previous.has(control) && control.tabIndex === 0) ??
      controls[0];
    for (const control of controls) setTabIndex(control, control === stop ? 0 : -1);
    observer.takeRecords();
  }

  refresh([]);
  observer.observe(container, {
    subtree: true,
    childList: true,
    attributeFilter: ["hidden", "disabled", "aria-disabled", "href", "role", "tabindex"],
  });
  // Surrounding panels and fieldsets can hide or disable the entire group.
  for (let parent = container.parentElement; parent; parent = parent.parentElement) {
    observer.observe(parent, { attributeFilter: ["hidden", "disabled", "aria-disabled"] });
  }
  return {
    disconnect: () => observer.disconnect(),
    read() {
      // A child may have changed just before a synchronous focus or key event.
      const records = observer.takeRecords();
      if (records.length) refresh(records);
      return { controls, items };
    },
    focus(control: HTMLElement) {
      if (control.tabIndex === 0) return;
      const previous = controls.find((item) => item.tabIndex === 0);
      if (previous) setTabIndex(previous, -1);
      setTabIndex(control, 0);
      observer.takeRecords();
    },
  };
}

/**
 * One tab stop whose focus roves across a container's controls with the arrow
 * keys (Home and End too). Nested composites such as a listbox, grid, or menu
 * keep their own keys and manage their own focus. Shared by Toolbar and
 * SplitButton; the caller owns the role and chains its own event handlers
 * before the returned ones.
 */
export function useRovingControls<T extends HTMLElement = HTMLElement>(
  orientation: "horizontal" | "vertical",
) {
  const watched = useRef<ReturnType<typeof watchControls> | null>(null);
  const containerRef = (container: T | null) => {
    watched.current?.disconnect();
    watched.current = container ? watchControls(container) : null;
  };
  useLayoutEffect(() => {
    watched.current?.read();
  });

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    const target = event.target;
    const state = watched.current;
    if (!state || !(target instanceof HTMLElement) || target === event.currentTarget) return;
    const control = state
      .read()
      .controls.find((element) => element === target || element.contains(target));
    if (control) state.focus(control);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target || !watched.current) return;
    if (event.key !== "Home" && event.key !== "End" && !event.key.startsWith("Arrow")) return;
    // Nested composites own their arrow, Home, and End keys.
    const composite = target.closest(NESTED_COMPOSITE_SELECTOR);
    if (composite && event.currentTarget.contains(composite)) return;
    const { controls, items } = watched.current.read();
    const currentIndex = controls.findIndex(
      (element) => element === target || element.contains(target),
    );
    if (currentIndex === -1) return;
    // APG: arrows may stop at the ends, so no looping, and a toolbar has no typeahead.
    const targetKey = getRovingFocusTarget(items, String(currentIndex), event.key, {
      orientation,
      dir: writingDirection(event.currentTarget),
    });
    if (targetKey === undefined) return;
    event.preventDefault();
    const nextControl = controls[Number(targetKey)];
    if (nextControl && nextControl !== target) nextControl.focus();
  };

  return { containerRef, onFocus, onKeyDown };
}
