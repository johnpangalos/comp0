/**
 * A drawing as path data, painted in this order: `solid` in ink, `hole` in paper with an ink
 * outline, `line` and `dash` as ink strokes, and `cut` as paper strokes over the solids.
 */
export type Shape = {
  solid?: string | undefined;
  hole?: string | undefined;
  line?: string | undefined;
  dash?: string | undefined;
  cut?: string | undefined;
};

export function rect(x: number, y: number, width: number, height: number, radius = 4) {
  if (width <= 0 || height <= 0) return "";
  const r = Math.min(radius, width / 2, height / 2);
  if (r === 0) return `M${x} ${y}h${width}v${height}h${-width}Z`;
  const w = width - 2 * r;
  const h = height - 2 * r;
  const corner = (dx: number, dy: number) => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
  return `M${x + r} ${y}h${w}${corner(r, r)}v${h}${corner(-r, r)}h${-w}${corner(-r, -r)}v${-h}${corner(r, -r)}Z`;
}

export function circle(x: number, y: number, radius: number) {
  if (radius <= 0) return "";
  return `M${x - radius} ${y}a${radius} ${radius} 0 1 1 ${2 * radius} 0a${radius} ${radius} 0 1 1 ${-2 * radius} 0Z`;
}
