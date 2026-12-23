import { Fragment, type ComponentProps, type KeyboardEvent } from "react";
import {
  SurfaceNameContext,
  useOverlaySurface,
  useRequiredPopoverContext,
  useSurfaceName,
  useUnmountOnClose,
  type PopoverPlacementProps,
  type UnmountOnCloseProps,
} from "../internal/overlay/index.js";
import { isComposingKey } from "../internal/ime.js";
import { type AsProp, partElement } from "../internal/polymorphic.js";

export type PopoverContentProps = Omit<ComponentProps<"div">, "popover"> &
  AsProp &
  PopoverPlacementProps &
  UnmountOnCloseProps & {
    /** Native popover mode; `none` renders in normal flow instead of the top layer. */
    popover?: "auto" | "manual" | "none" | undefined;
  };

export function PopoverContent({
  as,
  children,
  hidden,
  offset,
  onKeyDown,
  onToggle,
  placement,
  popover: popoverProp = "auto",
  ref,
  style,
  unmountOnClose,
  ...props
}: PopoverContentProps) {
  // Top layer by default, matching SelectPopover; pass popover="none" to
  // render in normal flow instead.
  const surface = useOverlaySurface<HTMLDivElement>({
    popover: popoverProp === "none" ? undefined : popoverProp,
    id: props.id,
    hidden,
    offset,
    onToggle,
    placement,
    ref,
    style,
    // The surface announces as a dialog, so opening must move focus into it;
    // Escape-to-close and screen-reader context depend on focus being inside.
    initialFocus(element) {
      if (element.contains(element.ownerDocument.activeElement)) return undefined;
      return (
        element.querySelector<HTMLElement>("[autofocus]") ??
        element.querySelector<HTMLElement>(
          "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])",
        ) ??
        element
      );
    },
  });
  const popover = useRequiredPopoverContext("PopoverContent");
  const mounted = useUnmountOnClose(
    unmountOnClose && as !== Fragment,
    popover.open,
    surface.surfaceRef,
  );
  const name = useSurfaceName(surface.props.id ?? popover.contentId, props);
  const Part = partElement(as, "div");
  return (
    <SurfaceNameContext value={name.context}>
      <Part
        data-comp0="popover-content"
        {...props}
        {...surface.props}
        {...name.attributes}
        role={props.role ?? "dialog"}
        tabIndex={props.tabIndex ?? -1}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.key !== "Escape" || isComposingKey(event)) return;
          event.preventDefault();
          popover.requestClose();
        }}
      >
        {mounted && children}
      </Part>
    </SurfaceNameContext>
  );
}
