import { type ComponentProps } from "react";
import { type AsProp, partElement } from "../internal/polymorphic.js";

export type SeparatorProps = ComponentProps<"hr"> &
  AsProp & {
    orientation?: "horizontal" | "vertical" | undefined;
  };

export function Separator({ as, orientation = "horizontal", ...props }: SeparatorProps) {
  if (orientation === "vertical") {
    // <hr> is horizontal-only, so a vertical separator renders a div with the
    // separator role spelled out. Pass role="presentation" for decoration.
    const Part = partElement(as, "div");
    const role = props.role ?? "separator";
    // A decorative separator has no orientation, and ARIA does not allow one on it.
    const defaultOrientation = role === "presentation" || role === "none" ? undefined : "vertical";
    return (
      <Part
        data-comp0="separator"
        {...props}
        role={role}
        aria-orientation={props["aria-orientation"] ?? defaultOrientation}
        data-orientation="vertical"
      />
    );
  }
  const Part2 = partElement(as, "hr");
  return <Part2 data-comp0="separator" {...props} data-orientation="horizontal" />;
}
