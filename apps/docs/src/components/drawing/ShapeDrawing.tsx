import { shapes } from "../../content/shapes.js";
import { ShapePaths } from "./ShapePaths.js";

type ShapeDrawingProps = {
  slug: string;
  className?: string | undefined;
};

/** The component's flat drawing. Set `--drawing-paper` to the color behind it. */
export function ShapeDrawing({ slug, className }: ShapeDrawingProps) {
  const shape = shapes[slug];
  if (!shape) return null;
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      strokeWidth="2.5"
      viewBox="0 0 160 110"
    >
      <ShapePaths shape={shape} />
    </svg>
  );
}
