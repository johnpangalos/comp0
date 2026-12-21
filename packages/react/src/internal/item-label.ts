import { Children, isValidElement, type ReactNode } from "react";

/** Text authored in JSX, excluding decorative branches; custom components can supply an explicit label. */
export function staticItemText(children: ReactNode): string {
  if (typeof children === "string") return children;
  if (typeof children === "number" || typeof children === "bigint") return String(children);
  if (children === null || children === undefined || typeof children === "boolean") return "";
  let text = "";
  Children.forEach(children, (child) => {
    if (typeof child === "string" || typeof child === "number" || typeof child === "bigint") {
      text += String(child);
    } else if (
      isValidElement<{ children?: ReactNode; hidden?: boolean; "aria-hidden"?: boolean | string }>(
        child,
      )
    ) {
      const hidden = child.props["aria-hidden"];
      if (!child.props.hidden && hidden !== true && hidden !== "true") {
        text += staticItemText(child.props.children);
      }
    }
  });
  return text;
}

/**
 * The text a collection item is known by: an explicit textValue, plain string
 * children, the rendered element's text, an aria-label, then the value.
 */
export function resolveItemLabel(options: {
  textValue: string | undefined;
  children: ReactNode;
  element: HTMLElement | null | undefined;
  ariaLabel: string | undefined;
  fallback: string;
}) {
  if (options.textValue) return options.textValue;
  if (typeof options.children === "string") return options.children;
  const crawled = options.element?.textContent?.replace(/\s+/g, " ").trim();
  if (crawled) return crawled;
  return options.ariaLabel ?? options.fallback;
}
