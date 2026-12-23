import type { Shape } from "./shape.js";

type ShapePathsProps = {
  shape: Shape;
  ink?: string | undefined;
  paper?: string | undefined;
};

export function ShapePaths({
  shape,
  ink = "currentColor",
  paper = "var(--drawing-paper)",
}: ShapePathsProps) {
  return (
    <>
      {shape.solid && <path d={shape.solid} fill={ink} stroke={ink} />}
      {shape.hole && <path d={shape.hole} fill={paper} stroke={ink} />}
      {shape.line && <path d={shape.line} stroke={ink} />}
      {shape.dash && <path d={shape.dash} stroke={ink} strokeDasharray="5 5" />}
      {shape.cut && <path d={shape.cut} stroke={paper} />}
    </>
  );
}
