import type { ComponentPart } from "../../content/types.js";

export type Numbered = { part: ComponentPart; number: number };

type ControlShape =
  | "button"
  | "field"
  | "textarea"
  | "search"
  | "stepper"
  | "checkbox"
  | "switch"
  | "slider"
  | "link"
  | "ghost"
  | "icon"
  | "block";

type ItemShape = "pin" | "row" | "tab" | "crumb" | "radio" | "slide" | "cell";
export type GraphicShape =
  | "connections"
  | "area"
  | "bar"
  | "boxplot"
  | "candlestick"
  | "column"
  | "dumbbell"
  | "heatmap"
  | "histogram"
  | "line"
  | "lollipop"
  | "map"
  | "open-to-close"
  | "pie"
  | "sankey"
  | "scatter"
  | "stacked-bar"
  | "stacked-column";

export type DiagramNode =
  | { type: "frame"; owner: Numbered; variant: "provider" | "container"; children: DiagramNode[] }
  | { type: "label"; owner: Numbered }
  | {
      type: "control";
      owner: Numbered;
      shape: ControlShape;
      value?: Numbered | undefined;
      chevron: boolean;
      wide?: boolean | undefined;
      glyph?: Glyph | undefined;
    }
  | { type: "row"; owner?: undefined; children: DiagramNode[] }
  | { type: "number-stepper"; owner: Numbered; buttons: Numbered[] }
  | { type: "color-area"; owner: Numbered; thumb: Numbered }
  | { type: "chip"; owner: Numbered }
  | { type: "feedback"; owner: Numbered }
  | { type: "graphic"; owner: Numbered; shape: GraphicShape }
  | { type: "table"; owner: Numbered }
  | { type: "panel"; owner: Numbered; children: DiagramNode[] }
  | { type: "items"; owner: Numbered; shape: ItemShape };

function inputShape(name: string): ControlShape {
  if (/text ?area/i.test(name)) return "textarea";
  if (/checkbox/i.test(name)) return "checkbox";
  if (/switch/i.test(name)) return "switch";
  if (/slider/i.test(name)) return "slider";
  if (/number/i.test(name)) return "stepper";
  if (/search/i.test(name)) return "search";
  if (/file|hidden/i.test(name)) return "ghost";
  return "field";
}

function loneRootShape(name: string): ControlShape {
  if (/button/i.test(name)) return "button";
  if (/link/i.test(name)) return "link";
  if (/hidden/i.test(name)) return "ghost";
  return "block";
}

export function itemShape(name: string): ItemShape {
  if (/^(ImageReview(Marker|Preview)|MapMarker)$/.test(name)) return "pin";
  if (/radio/i.test(name)) return "radio";
  if (/slide/i.test(name)) return "slide";
  // A comparison is a table whose columns are options and whose cells are values.
  if (/cell|^ComparisonValue$|^(Month|Year)PickerGrid$/i.test(name)) return "cell";
  if (/^(ComparisonOption|PaginationItem|RatingItem|ColorSwatchPickerItem)$/.test(name))
    return "tab";
  if (/^ta[bg](?![a-z])/i.test(name)) return "tab";
  if (/button|column/i.test(name)) return "tab";
  if (/breadcrumb/i.test(name)) return "crumb";
  return "row";
}

function graphicShape(name: string): GraphicShape {
  if (name === "ConnectLines") return "connections";
  if (/boxplot/i.test(name)) return "boxplot";
  if (/dumbbell/i.test(name)) return "dumbbell";
  if (/open.?to.?close/i.test(name)) return "open-to-close";
  if (/lollipop/i.test(name)) return "lollipop";
  if (/^(mapchart|maplayer)/i.test(name)) return "map";
  if (/candlestick/i.test(name)) return "candlestick";
  if (/stackedbar/i.test(name)) return "stacked-bar";
  if (/stackedcolumn/i.test(name)) return "stacked-column";
  if (/scatter/i.test(name)) return "scatter";
  if (/histogram/i.test(name)) return "histogram";
  if (/heatmap/i.test(name)) return "heatmap";
  if (/sankey/i.test(name)) return "sankey";
  if (/pie/i.test(name)) return "pie";
  if (/line/i.test(name)) return "line";
  if (/area/i.test(name)) return "area";
  if (/column/i.test(name)) return "column";
  return "bar";
}

type Glyph = "swap" | "close" | "back" | "forward" | "play" | "grip";

const triggerGlyphs: [RegExp, Glyph][] = [
  [/^Connect(Output|InputTrigger)$/, "swap"],
  [/disconnect/i, "close"],
  [/clear|close|dismiss|remove/i, "close"],
  [/previous|back/i, "back"],
  [/next|forward/i, "forward"],
  [/play|pause|autoplay/i, "play"],
  [/drag|handle|grip/i, "grip"],
  [/resiz/i, "swap"],
];

function triggerNode(entry: Numbered, rest: Numbered[], value?: Numbered): DiagramNode {
  if (/context/i.test(entry.part.name)) {
    return { type: "control", owner: entry, shape: "ghost", chevron: false };
  }
  const glyph = triggerGlyphs.find(([pattern]) => pattern.test(entry.part.name))?.[1];
  if (glyph) return { type: "control", owner: entry, shape: "icon", glyph, chevron: false };
  // A decision acts at once, whatever surface happens to come after it.
  const decides = /approve|deny|accept|reject|resolve|reopen/i.test(entry.part.name);
  const chevron =
    value !== undefined ||
    /menu/i.test(entry.part.name) ||
    (!decides && rest.some((e) => e.part.kind === "item" || e.part.kind === "region"));
  const wide = rest.some((e) => e.part.kind === "content") || value !== undefined;
  return { type: "control", owner: entry, shape: "button", value, chevron, wide };
}

// Turns the ordered part list into a nested wireframe: providers become dashed
// frames around what follows, triggers absorb their value and sit together in
// one row when consecutive, regions wrap the items/inputs that follow them,
// and the first content part becomes a floating panel holding the rest.
export function parseParts(list: Numbered[]): DiagramNode[] {
  const nodes: DiagramNode[] = [];
  let i = 0;
  while (i < list.length) {
    const entry = list[i];
    if (!entry) break;
    const kind = entry.part.kind;
    if (kind === "label") {
      nodes.push({ type: "label", owner: entry });
      i += 1;
    } else if (kind === "feedback") {
      nodes.push({ type: "feedback", owner: entry });
      i += 1;
    } else if (kind === "value") {
      nodes.push({ type: "chip", owner: entry });
      i += 1;
    } else if (kind === "graphic") {
      const run: DiagramNode[] = [];
      while (i < list.length) {
        const current = list[i];
        if (!current || current.part.kind !== "graphic") break;
        run.push({ type: "graphic", owner: current, shape: graphicShape(current.part.name) });
        i += 1;
      }
      nodes.push(run.length === 1 ? run[0]! : { type: "row", children: run });
    } else if (kind === "table") {
      nodes.push({ type: "table", owner: entry });
      i += 1;
    } else if (kind === "input") {
      const inputControlShape = inputShape(entry.part.name);
      const control: DiagramNode = {
        type: "control",
        owner: entry,
        shape: inputControlShape,
        chevron: false,
      };
      const next = list[i + 1];
      const afterNext = list[i + 2];
      const hasStepperButtons =
        inputControlShape === "stepper" &&
        next?.part.kind === "trigger" &&
        afterNext?.part.kind === "trigger" &&
        /increment|increase/i.test(next.part.name) &&
        /decrement|decrease/i.test(afterNext.part.name);
      if (hasStepperButtons) {
        nodes.push({ type: "number-stepper", owner: entry, buttons: [next, afterNext] });
        i += 3;
      } else if (next && next.part.kind === "trigger") {
        nodes.push({ type: "row", children: [control, triggerNode(next, list.slice(i + 2))] });
        i += 2;
      } else {
        nodes.push(control);
        i += 1;
      }
    } else if (kind === "trigger") {
      const run: DiagramNode[] = [];
      while (i < list.length) {
        const current = list[i];
        if (
          current?.part.kind === "label" &&
          /PickerHeader$/.test(current.part.name) &&
          list[i + 1]?.part.kind === "trigger"
        ) {
          run.push({ type: "label", owner: current });
          i += 1;
          continue;
        }
        if (!current || current.part.kind !== "trigger") break;
        const next = list[i + 1];
        const value = next?.part.kind === "value" ? next : undefined;
        i += value ? 2 : 1;
        run.push(triggerNode(current, list.slice(i), value));
      }
      const first = run[0];
      if (run.length === 1 && first) {
        nodes.push(first);
      } else {
        // Side-by-side triggers share one row, so none of them renders wide.
        nodes.push({
          type: "row",
          children: run.map((node) =>
            node.type === "control" ? { ...node, wide: undefined } : node,
          ),
        });
      }
    } else if (kind === "content") {
      const rest = list.slice(i + 1);
      const chips = rest.filter((e) => e.part.kind === "content");
      const inner = rest.filter((e) => e.part.kind !== "content");
      nodes.push({
        type: "panel",
        owner: entry,
        children: [
          ...chips.map((chip): DiagramNode => ({ type: "chip", owner: chip })),
          ...parseParts(inner),
        ],
      });
      i = list.length;
    } else if (
      kind === "region" &&
      /color ?area/i.test(entry.part.name) &&
      /thumb/i.test(list[i + 1]?.part.name ?? "")
    ) {
      nodes.push({ type: "color-area", owner: entry, thumb: list[i + 1]! });
      i += 2;
    } else if (kind === "region") {
      let j = i + 1;
      while (j < list.length) {
        const inner = list[j]?.part.kind;
        const layer = entry.part.name === "MapViewport" && inner === "graphic";
        if (inner !== "item" && inner !== "input" && !layer) break;
        j += 1;
      }
      nodes.push({
        type: "frame",
        owner: entry,
        variant: "container",
        children: parseParts(list.slice(i + 1, j)),
      });
      i = j;
    } else if (kind === "item") {
      const rest = list.slice(i + 1);
      const wrapsOtherParts = rest.some(
        (e) => e.part.kind === "label" || e.part.kind === "trigger",
      );
      if (wrapsOtherParts) {
        nodes.push({
          type: "frame",
          owner: entry,
          variant: "container",
          children: parseParts(rest),
        });
        i = list.length;
      } else {
        nodes.push({ type: "items", owner: entry, shape: itemShape(entry.part.name) });
        i += 1;
      }
    } else {
      const rest = list.slice(i + 1);
      if (rest.length === 0) {
        nodes.push({
          type: "control",
          owner: entry,
          shape: loneRootShape(entry.part.name),
          chevron: false,
        });
        i = list.length;
      } else if (!entry.part.ownsDom) {
        nodes.push({
          type: "frame",
          owner: entry,
          variant: "provider",
          children: parseParts(rest),
        });
        i = list.length;
      } else {
        // A DOM-owning root mid-list is a list container (TabList, sections):
        // it wraps directly following items and the labels or controls inside them.
        let j = i + 1;
        while (j < list.length && list[j]?.part.kind === "item") j += 1;
        while (
          j < list.length &&
          (list[j]?.part.kind === "label" ||
            list[j]?.part.kind === "trigger" ||
            list[j]?.part.kind === "value")
        ) {
          j += 1;
        }
        // A prefix and its input share the same border and sit side by side.
        if (entry.part.name === "InputGroup" && list[j]?.part.kind === "input") j += 1;
        // The outermost root holds every other part.
        if (entry.number === 1) j = list.length;
        const children = j > i + 1 ? list.slice(i + 1, j) : rest;
        nodes.push({
          type: "frame",
          owner: entry,
          variant: "container",
          children: parseParts(children),
        });
        i = j > i + 1 ? j : list.length;
      }
    }
  }
  return nodes;
}
