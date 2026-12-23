import { shapes } from "../../content/shapes.js";
import type { ComponentPart } from "../../content/types.js";
import { parseParts, type DiagramNode, type GraphicShape, type Numbered } from "./diagram.js";
import { lifted, pinRadius, type Area, type Guide, type Plate, type Scene } from "./scene.js";
import { circle, rect, type Shape } from "./shape.js";
import { words } from "./words.js";

type Spot = Area & { part: number; z: number; container: boolean };

const sheetWidth = 250;
const gap = 9;
const inset = 13;
const clearance = 56;
const spread = 270;
const pinSpacing = 44;
const pinMargin = 40;

const graphics: Record<GraphicShape, string> = {
  connections: "connect",
  area: "area-chart",
  bar: "bar-chart",
  boxplot: "boxplot-chart",
  candlestick: "candlestick-chart",
  column: "column-chart",
  dumbbell: "dumbbell-chart",
  heatmap: "heatmap-chart",
  histogram: "histogram-chart",
  line: "line-chart",
  lollipop: "lollipop-chart",
  map: "map-chart",
  "open-to-close": "open-to-close-chart",
  pie: "pie-chart",
  sankey: "sankey-chart",
  scatter: "scatter-chart",
  "stacked-bar": "stacked-bar-chart",
  "stacked-column": "stacked-column-chart",
};

/** Regions that hold media rather than parts; they show the component's own flat drawing. */
const mediaRegion =
  /^(MapViewport|ImageReviewSurface|VideoReviewMedia|ModelReview\w*|Animation\w*|AudioReview\w*)$/;

/** How many sheets a node stacks on top of its own. */
function depth(node: DiagramNode): number {
  if (node.type === "frame") return 1 + Math.max(0, ...node.children.map(depth));
  if (node.type === "panel") return 2 + Math.max(0, ...node.children.map(depth));
  if (node.type === "row") return Math.max(0, ...node.children.map(depth));
  if (node.type === "color-area" || node.type === "number-stepper") return 1;
  return node.type === "control" && node.value ? 1 : 0;
}

/** Where a point on a sheet lands in the drawing, before the sheet is lifted. */
export function project(x: number, y: number) {
  return { x: 0.866 * (x - y), y: 0.5 * (x + y) };
}

function bar(x: number, y: number, width: number) {
  return `M${x} ${y}h${Math.max(8, Math.round(width))}`;
}

class Layout {
  plates: Plate[] = [];
  guides: Guide[] = [];
  spots: Spot[] = [];
  private slug: string;

  constructor(slug: string) {
    this.slug = slug;
  }

  add(
    part: number,
    z: number,
    area: Area,
    options: Partial<Omit<Plate, "part" | "z" | "area">> & {
      radius?: number;
      container?: boolean;
    } = {},
  ) {
    const { radius = 6, container = false, ...rest } = options;
    this.plates.push({
      part,
      z,
      area,
      outline: rect(area.x, area.y, area.width, area.height, radius),
      look: "paper",
      marks: {},
      texts: [],
      ...rest,
    });
    // Repeated items share one callout, on the first of them.
    if (!this.spots.some((spot) => spot.part === part))
      this.spots.push({ ...area, part, z, container });
  }

  /** Real words where the docs know some, and a grey-box line where they do not. */
  copy(owner: Numbered, x: number, y: number, width: number, index = 0) {
    const text = (words[`${this.slug}.${owner.part.name}`] ?? words[owner.part.name])?.[index];
    if (text && text.length * 9.5 < width) return { texts: [{ x, y: y + 6, text }] };
    return { marks: { line: bar(x, y, width * (index % 2 === 0 ? 0.62 : 0.44)) } };
  }

  stack(nodes: DiagramNode[], x: number, y: number, width: number, z: number) {
    // A lifted sheet slides up the page, over whatever is laid out behind it. Floating panels go to
    // the back so their trigger stays in view, and deeper frames get room behind them.
    const ordered = [
      ...nodes.filter((node) => node.type === "panel"),
      ...nodes.filter((node) => node.type !== "panel"),
    ];
    let bottom = y;
    let previous: DiagramNode | undefined;
    const crowded = ordered.filter((node) => node.type === "items").length > 1;
    for (const node of ordered) {
      if (previous) bottom += gap + clearance * Math.max(0, depth(node) - depth(previous));
      if (node.type === "items") bottom += this.items(node, x, bottom, width, z, crowded ? 2 : 3);
      else bottom += this.place(node, x, bottom, width, z);
      previous = node;
    }
    return bottom - y;
  }

  /** Dotted lines from a sheet's outermost children down to the sheet they sit on. */
  tie(children: Plate[], from: number) {
    const first = children[0];
    if (!first) return;
    const reach = ({ area }: Plate) => area.y + area.height - area.x;
    const reachRight = ({ area }: Plate) => area.x + area.width - area.y;
    const left = children.reduce((best, plate) => (reach(plate) > reach(best) ? plate : best)).area;
    const right = children.reduce((best, plate) =>
      reachRight(plate) > reachRight(best) ? plate : best,
    ).area;
    this.guides.push(
      { ...project(left.x + 3, left.y + left.height - 3), from, to: first.z },
      { ...project(right.x + right.width - 3, right.y + 3), from, to: first.z },
    );
  }

  /** Lays out a frame's children, then slides the frame in under them. */
  frame(
    node: Extract<DiagramNode, { type: "frame" | "panel" }>,
    x: number,
    y: number,
    width: number,
    z: number,
  ) {
    const { owner, children } = node;
    const at = this.plates.length;
    const spot = this.spots.length;
    const inner = this.stack(children, x + inset, y + inset, width - 2 * inset, z + 1);
    let height = inner + 2 * inset;
    const options: Parameters<Layout["add"]>[3] = { radius: 10, container: true };
    if (node.type === "frame" && node.variant === "provider") options.look = "dash";
    const shape = shapes[this.slug];
    if (shape && mediaRegion.test(owner.part.name)) {
      const scale = (width - 2 * inset) / 160;
      height = Math.max(height, 110 * scale + 8);
      options.art = { shape, x: x + inset, y: y + 4, scale };
    } else if (children.length === 0) {
      height = 66;
      options.container = false;
      Object.assign(options, this.copy(owner, x + 16, y + 20, width - 32));
      options.marks = {
        line: `${options.marks?.line ?? ""}${bar(x + 16, y + 36, width * 0.7)}${bar(x + 16, y + 50, width * 0.45)}`,
      };
    }
    this.add(owner.number, z, { x, y, width, height }, options);
    this.plates.splice(at, 0, ...this.plates.splice(-1));
    this.spots.splice(spot, 0, ...this.spots.splice(-1));
    this.tie(
      this.plates.slice(at + 1).filter((plate) => plate.z === z + 1),
      z,
    );
    return height;
  }

  place(node: DiagramNode, x: number, y: number, width: number, z: number): number {
    switch (node.type) {
      case "frame":
        return this.frame(node, x, y, width, z);
      case "panel": {
        const at = this.plates.length;
        const height = this.frame(node, x, y, width, z + 1);
        if (z > 0) this.tie(this.plates.slice(at, at + 1), z - 1);
        return height;
      }
      case "row":
        return this.row(node.children, x, y, width, z);
      case "label": {
        const area = { x, y, width: width * 0.56, height: 26 };
        this.add(
          node.owner.number,
          z,
          area,
          this.copy(node.owner, x + 10, y + 13, area.width - 20),
        );
        return area.height;
      }
      case "feedback": {
        const area = { x, y, width: width * 0.8, height: 26 };
        const copy = this.copy(node.owner, x + 28, y + 13, area.width - 38);
        this.add(node.owner.number, z, area, {
          ...copy,
          marks: { ...copy.marks, solid: circle(x + 15, y + 13, 4) },
        });
        return area.height;
      }
      case "chip": {
        // A whole calendar inside another picker's popover brings its own drawing along.
        const calendar = { Calendar: "calendar", RangeCalendar: "range-calendar" };
        const slug = Object.entries(calendar).find(([name]) => name === node.owner.part.name)?.[1];
        const month = slug ? shapes[slug] : undefined;
        if (month) {
          const scale = Math.min(width / 160, 0.95);
          const height = 110 * scale;
          const art = { shape: month, x: x + (width - 160 * scale) / 2, y, scale };
          this.add(node.owner.number, z, { x, y, width, height }, { art });
          return height;
        }
        const area = { x, y, width: width * 0.5, height: 30 };
        this.add(node.owner.number, z, area, {
          radius: 15,
          ...this.copy(node.owner, x + 14, y + 15, area.width - 28),
        });
        return area.height;
      }
      case "graphic": {
        const scale = Math.min(width / 160, 0.95);
        const height = 110 * scale;
        const shape = shapes[graphics[node.shape]]!;
        this.add(
          node.owner.number,
          z,
          { x, y, width, height },
          {
            art: { shape, x: x + (width - 160 * scale) / 2, y, scale },
          },
        );
        return height;
      }
      case "table": {
        const height = 78;
        const column = width / 3;
        this.add(
          node.owner.number,
          z,
          { x, y, width, height },
          {
            marks: {
              solid: rect(x, y, width, 24, 6),
              line: `M${x} ${y + 51}h${width}M${x + column} ${y}v${height}M${x + 2 * column} ${y}v${height}`,
              cut: bar(x + 12, y + 12, column * 0.5) + bar(x + column + 12, y + 12, column * 0.5),
            },
          },
        );
        return height;
      }
      case "color-area": {
        const height = 92;
        this.add(
          node.owner.number,
          z,
          { x, y, width, height },
          {
            container: true,
            marks: { solid: `M${x} ${y + 20}L${x + width * 0.8} ${y + height}H${x}Z` },
          },
        );
        this.add(
          node.thumb.number,
          z + 1,
          { x: x + width * 0.6, y: y + 20, width: 28, height: 28 },
          { radius: 14 },
        );
        return height;
      }
      case "number-stepper": {
        const height = 42;
        this.add(
          node.owner.number,
          z,
          { x, y, width, height },
          {
            container: true,
            ...this.copy(node.owner, x + 16, y + 21, width * 0.4),
          },
        );
        node.buttons.forEach((button, index) => {
          const left = x + width - 38 * (2 - index) - 2;
          const middle = { x: left + 17, y: y + 21 };
          const plus = index === 0 ? `M${middle.x} ${middle.y - 7}v14` : "";
          this.add(
            button.number,
            z + 1,
            { x: left, y: y + 4, width: 34, height: 34 },
            {
              marks: { line: `M${middle.x - 7} ${middle.y}h14${plus}` },
            },
          );
        });
        return height;
      }
      case "items":
        return this.items(node, x, y, width, z, 3);
      case "control":
        return this.control(node, x, y, width, z);
    }
  }

  row(nodes: DiagramNode[], x: number, y: number, width: number, z: number) {
    const fixed = nodes.filter((node) => node.type === "control" && node.shape === "icon").length;
    const flexible = nodes.length - fixed;
    const free = width - fixed * 38 - gap * (nodes.length - 1);
    let left = x;
    let height = 0;
    for (const node of nodes) {
      const icon = node.type === "control" && node.shape === "icon";
      const share = icon ? 38 : free / flexible;
      height = Math.max(height, this.place(node, left, y, share, z));
      left += share + gap;
    }
    return height;
  }

  control(
    node: Extract<DiagramNode, { type: "control" }>,
    x: number,
    y: number,
    width: number,
    z: number,
  ) {
    const { owner, shape, value, chevron } = node;
    const part = owner.number;
    if (shape === "icon") {
      const cx = x + 19;
      const cy = y + 19;
      const glyphs = {
        swap: `M${cx - 8} ${cy - 4}h14l-4-4M${cx + 8} ${cy + 4}h-14l4 4`,
        close: `M${cx - 6} ${cy - 6}l12 12M${cx + 6} ${cy - 6}l-12 12`,
        back: `M${cx + 3} ${cy - 7}l-7 7 7 7`,
        forward: `M${cx - 3} ${cy - 7}l7 7-7 7`,
        play: `M${cx - 5} ${cy - 7}v14l12-7Z`,
        grip: `M${cx - 8} ${cy - 5}h16M${cx - 8} ${cy}h16M${cx - 8} ${cy + 5}h16`,
      };
      this.add(
        part,
        z,
        { x, y, width: 38, height: 38 },
        {
          marks: { line: glyphs[node.glyph ?? "close"] },
        },
      );
      return 38;
    }
    if (shape === "checkbox" || shape === "switch") {
      const wide = shape === "switch" ? 60 : 34;
      const mark: Shape = { line: `M${x + 9} ${y + 18}l6 6 11-13` };
      if (shape === "switch") mark.solid = circle(x + 43, y + 17, 11);
      if (shape === "switch") mark.line = "";
      this.add(
        part,
        z,
        { x, y, width: wide, height: 34 },
        {
          radius: shape === "switch" ? 17 : 6,
          marks: mark,
        },
      );
      return 34;
    }
    if (shape === "slider") {
      this.add(
        part,
        z,
        { x, y, width, height: 34 },
        {
          radius: 17,
          marks: {
            line: `M${x + 16} ${y + 17}h${width - 32}`,
            solid:
              rect(x + 16, y + 14, width * 0.45, 6, 3) + circle(x + 16 + width * 0.45, y + 17, 10),
          },
        },
      );
      return 34;
    }
    if (shape === "ghost") {
      const height = 66;
      this.add(
        part,
        z,
        { x, y, width, height },
        {
          look: "dash",
          ...this.copy(owner, x + 16, y + 33, width - 32),
        },
      );
      return height;
    }
    const field =
      shape === "field" || shape === "search" || shape === "textarea" || shape === "stepper";
    if (field) {
      const height = shape === "textarea" ? 74 : 40;
      const start = shape === "search" ? x + 34 : x + 16;
      const copy = this.copy(owner, start, y + 20, width - 60);
      let line = copy.marks?.line ?? "";
      if (shape === "search") line += `${circle(x + 18, y + 18, 6)}M${x + 22} ${y + 23}l5 5`;
      if (shape === "textarea")
        line += bar(x + 16, y + 38, width * 0.7) + bar(x + 16, y + 56, width * 0.4);
      this.add(part, z, { x, y, width, height }, { ...copy, marks: { line } });
      return height;
    }
    const height = 40;
    const isButton = shape === "button";
    const copy = this.copy(owner, x + 16, y + 20, width - 50);
    let line = value ? "" : (copy.marks?.line ?? "");
    if (chevron) line += `M${x + width - 28} ${y + 17}l6 6 6-6`;
    this.add(
      part,
      z,
      { x, y, width, height },
      {
        look: isButton && !value ? "ink" : "paper",
        container: Boolean(value),
        texts: value ? [] : (copy.texts ?? []),
        marks: { line },
      },
    );
    if (value) {
      const area = { x: x + 8, y: y + 7, width: width * 0.56, height: 26 };
      this.add(value.number, z + 1, area, this.copy(value, area.x + 8, y + 20, area.width - 16));
    }
    return height;
  }

  items(
    node: Extract<DiagramNode, { type: "items" }>,
    x: number,
    y: number,
    width: number,
    z: number,
    rows: number,
  ) {
    const { owner, shape } = node;
    const part = owner.number;
    if (shape === "pin") {
      const left = owner.part.name.endsWith("Preview") ? x + width * 0.62 : x + width * 0.24;
      this.add(
        part,
        z,
        { x: left, y: y + 8, width: 34, height: 34 },
        {
          radius: 17,
          marks: { line: `M${left + 17} ${y + 17}v16M${left + 9} ${y + 25}h16` },
        },
      );
      return 50;
    }
    if (shape === "cell") {
      const columns = 4;
      const cell = (width - gap * (columns - 1)) / columns;
      for (let index = 0; index < columns * rows; index += 1) {
        const left = x + (index % columns) * (cell + gap);
        const top = y + Math.floor(index / columns) * 33;
        this.add(
          part,
          z,
          { x: left, y: top, width: cell, height: 26 },
          {
            radius: 4,
            look: index === 5 ? "ink" : "paper",
            marks: { line: bar(left + cell / 2 - 6, top + 13, 12) },
          },
        );
      }
      return rows * 33 - 7;
    }
    if (shape === "tab" || shape === "crumb" || shape === "slide") {
      const height = shape === "slide" ? 70 : 34;
      const share = (width - 2 * gap) / 3;
      for (let index = 0; index < 3; index += 1) {
        const left = x + index * (share + gap);
        this.add(
          part,
          z,
          { x: left, y, width: share, height },
          {
            look: index === 0 ? "ink" : "paper",
            ...this.copy(owner, left + 9, y + height / 2, share - 12, index),
          },
        );
      }
      return height;
    }
    const height = 33;
    const picks = /Option$|^Radio$|^Tag$/.test(owner.part.name);
    for (let index = 0; index < rows; index += 1) {
      const top = y + index * (height + 6);
      const start = shape === "radio" ? x + 38 : x + 14;
      const copy = this.copy(owner, start, top + height / 2, width - 60, index);
      let line = copy.marks?.line ?? "";
      if (shape === "radio") line += circle(x + 19, top + height / 2, 8);
      this.add(
        part,
        z,
        { x, y: top, width, height },
        {
          ...copy,
          marks: { line },
          check: picks && index === 1 ? { x: x + width - 22, y: top + height / 2 } : undefined,
        },
      );
    }
    return rows * (height + 6) - 6;
  }
}

/** Spaces labels in one column so none overlap, keeping each as near its own part as it can. */
function spaceOut(wanted: number[]) {
  const order = wanted.map((_, index) => index).sort((a, b) => wanted[a]! - wanted[b]! || a - b);
  const placed = [...wanted];
  order.forEach((index, position) => {
    const before = order[position - 1];
    if (before !== undefined)
      placed[index] = Math.max(placed[index]!, placed[before]! + pinSpacing);
  });
  const drift = placed.reduce((sum, value, index) => sum + value - wanted[index]!, 0);
  return placed.map((value) => value - drift / Math.max(1, placed.length));
}

/**
 * Turns the ordered part list into stacked sheets, from the same small layout language the parts
 * already speak (`kind`, `ownsDom`, and order; see "Take-apart drawings" in AGENTS.md).
 */
export function takeApart(slug: string, parts: ComponentPart[]): Scene | undefined {
  if (parts.length < 2) return undefined;
  const nodes = parseParts(parts.map((part, index) => ({ part, number: index + 1 })));
  const layout = new Layout(slug);
  layout.stack(nodes, 0, 0, sheetWidth, 0);
  const { spots, guides } = layout;
  // Paint from the bottom sheet up; sheets at one height never overlap.
  const plates = layout.plates
    .map((plate, order) => ({ plate, order }))
    .sort((a, b) => a.plate.z - b.plate.z || a.order - b.order)
    .map(({ plate }) => plate);

  const top = Math.max(...plates.map((plate) => plate.z));
  const lift = top === 0 ? 0 : Math.min(72, spread / top);
  const scale = { lift, middle: top / 2 };

  const corners = spots.flatMap(({ x, y, width, height, z }) =>
    [
      [x, y],
      [x + width, y],
      [x, y + height],
      [x + width, y + height],
    ].map(([cx, cy]) => ({ ...project(cx!, cy!), z })),
  );
  const left = Math.min(...corners.map((corner) => corner.x)) - pinMargin;
  const right = Math.max(...corners.map((corner) => corner.x)) + pinMargin;

  // Each callout leaves from the end of its part nearest a side, and the sides share the work.
  const anchors = spots.map((spot) => {
    const { x, y, width, height } = spot;
    const middle = spot.container ? 0 : height / 2;
    return {
      spot,
      left: project(x + (spot.container ? 0 : 6), y + height - middle),
      right: project(x + width - (spot.container ? 0 : 6), y + middle),
    };
  });
  // A callout line that would run over another part costs more than a longer line does.
  const crossings = (from: { x: number; y: number }, to: number, own: Spot) =>
    spots.filter((other) => {
      if (other === own || other.container) return false;
      const y = from.y + lifted(scale, own.z, 1) - lifted(scale, other.z, 1);
      return Array.from({ length: 24 }, (_, step) => from.x + ((to - from.x) * step) / 24).some(
        (x) => {
          const over = (y / 0.5 + x / 0.866) / 2;
          const down = (y / 0.5 - x / 0.866) / 2;
          return (
            over > other.x &&
            over < other.x + other.width &&
            down > other.y &&
            down < other.y + other.height
          );
        },
      );
    }).length;
  const sides: Record<"left" | "right", typeof anchors> = { left: [], right: [] };
  for (const anchor of anchors) {
    const reachLeft =
      anchor.left.x -
      left +
      sides.left.length * 60 +
      crossings(anchor.left, left, anchor.spot) * 400;
    const reachRight =
      right -
      anchor.right.x +
      sides.right.length * 60 +
      crossings(anchor.right, right, anchor.spot) * 400;
    sides[reachLeft < reachRight ? "left" : "right"].push(anchor);
  }
  const pins = (["left", "right"] as const).flatMap((side) => {
    const column = sides[side];
    const at = (apart: number) =>
      spaceOut(column.map(({ spot, ...ends }) => ends[side].y + lifted(scale, spot.z, apart)));
    const apart = at(1);
    const together = at(0);
    return column.map(({ spot, ...ends }, index) => ({
      part: spot.part,
      z: spot.z,
      ...ends[side],
      labelX: side === "left" ? left : right,
      apart: apart[index]!,
      together: together[index]!,
    }));
  });

  const heights = [
    ...corners.flatMap(({ y, z }) => [y + lifted(scale, z, 0), y + lifted(scale, z, 1)]),
    ...pins.flatMap((pin) => [pin.apart, pin.together]),
  ];
  const edge = pinRadius + 5;
  const highest = Math.min(...heights) - edge;
  const lowest = Math.max(...heights) + edge;
  const view = {
    x: left - edge,
    y: highest,
    width: right - left + 2 * edge,
    height: lowest - highest,
  };
  return { ...scale, view, plates, guides, pins: pins.sort((a, b) => a.part - b.part) };
}
