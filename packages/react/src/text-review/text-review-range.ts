import { type TextReviewAnchor } from "./text-review-shared.js";

const contextLength = 32;

export function createTextAnchor(
  text: string,
  start: number,
  end: number,
): TextReviewAnchor | null {
  if (start < 0 || end <= start || end > text.length) return null;
  const exact = text.slice(start, end);
  if (!exact.trim()) return null;

  return {
    start,
    end,
    exact,
    prefix: text.slice(Math.max(0, start - contextLength), start),
    suffix: text.slice(end, end + contextLength),
  };
}

/** A textarea exposes each CRLF pair as one LF, but anchors use the original text. */
export function textareaSourceOffset(text: string, offset: number) {
  let source = offset;
  for (
    let pair = text.indexOf("\r\n");
    pair >= 0 && pair < source;
    pair = text.indexOf("\r\n", pair + 2)
  ) {
    source += 1;
  }
  return source;
}

export function selectionAnchor(content: HTMLElement, selection: Selection) {
  if (
    selection.rangeCount !== 1 ||
    !content.contains(selection.anchorNode) ||
    !content.contains(selection.focusNode)
  ) {
    return undefined;
  }
  if (selection.isCollapsed) return null;
  const selected = selection.getRangeAt(0);
  const before = content.ownerDocument.createRange();
  before.selectNodeContents(content);
  before.setEnd(selected.startContainer, selected.startOffset);
  const start = before.toString().length;
  return createTextAnchor(content.textContent ?? "", start, start + selected.toString().length);
}

type Hits = Map<string, number | null>;
type ContextIndex = { full: Hits; left: Hits; right: Hits };

function record(hits: Hits, phrase: string, at: number) {
  hits.set(phrase, hits.has(phrase) ? null : at);
}

// Index a shifted quote only on its second lookup, and only for this passage.
// A complete context beats every partial match. Two identical contexts tie.
function contextLookup(text: string) {
  const seen = new Set<string>();
  const indexes = new Map<string, ContextIndex>();
  // Bound both the number and size of retained phrases for arbitrary input.
  let remaining = 16384;
  return ({ exact, prefix, suffix }: TextReviewAnchor) => {
    // Imported annotations may use a shorter window than createTextAnchor.
    const width = prefix.length;
    if (!width || width > contextLength || suffix.length !== width || exact.length > 128)
      return undefined;
    const key = `${width}:${exact}`;
    let hits = indexes.get(key);
    if (!hits) {
      if (!remaining) return undefined;
      if (!seen.has(key)) {
        if (seen.size < 1024) seen.add(key);
        return undefined;
      }
      hits = { full: new Map(), left: new Map(), right: new Map() };
      for (let at = text.indexOf(exact); at >= 0; at = text.indexOf(exact, at + 1)) {
        const end = at + exact.length;
        // A partial index cannot establish uniqueness. Fall back to the full scan.
        if (!remaining) return undefined;
        remaining--;
        // Even a quote at the edge can win on its one remaining side.
        if (at >= width) record(hits.left, text.slice(at - width, at), at);
        if (end + width <= text.length) record(hits.right, text.slice(end, end + width), at);
        if (at >= width && end + width <= text.length)
          record(hits.full, text.slice(at - width, end + width), at);
      }
      indexes.set(key, hits);
    }
    const full = hits.full.get(prefix + exact + suffix);
    if (full !== undefined) return full;
    // Equal-length sides score equally. Without a full match, hits on
    // both sides necessarily refer to different occurrences.
    const left = hits.left.get(prefix);
    const right = hits.right.get(suffix);
    if (left !== undefined && right !== undefined) return null;
    return left ?? right ?? null;
  };
}

function resolveOffset(
  text: string,
  anchor: TextReviewAnchor,
  lookup: ReturnType<typeof contextLookup>,
) {
  const { exact, start, end, prefix, suffix } = anchor;
  if (!exact.trim()) return null;
  if (
    start >= 0 &&
    text.slice(start, end) === exact &&
    text.endsWith(prefix, start) &&
    text.startsWith(suffix, end)
  ) {
    return start;
  }

  // A unique occurrence wins regardless of context and needs no index.
  const first = text.indexOf(exact);
  if (first < 0) return null;
  if (text.indexOf(exact, first + 1) < 0) return first;

  const match = lookup(anchor);
  if (match !== undefined) return match;

  let best: number | null = null;
  let bestScore = -1;
  for (let offset = first; offset >= 0; offset = text.indexOf(exact, offset + 1)) {
    const prefixMatches = text.endsWith(prefix, offset);
    const suffixMatches = text.startsWith(suffix, offset + exact.length);
    const score = (prefixMatches ? prefix.length : 0) + (suffixMatches ? suffix.length : 0);
    if (score > bestScore) {
      best = offset;
      bestScore = score;
    } else if (score === bestScore) {
      best = null;
    }
  }
  return best;
}

export function textRangeResolver(content: HTMLElement, text: string) {
  const document = content.ownerDocument;
  const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
  const nodes: { node: Node; start: number; end: number }[] = [];
  let length = 0;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const end = length + (node.textContent?.length ?? 0);
    if (end > length) nodes.push({ node, start: length, end });
    length = end;
  }

  function nodeAt(offset: number) {
    let low = 0;
    let high = nodes.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (nodes[middle]!.end <= offset) low = middle + 1;
      else high = middle;
    }
    return nodes[low];
  }

  const lookup = contextLookup(text);
  return (anchor: TextReviewAnchor) => {
    const start = resolveOffset(text, anchor, lookup);
    if (start === null || start < 0) return null;
    const end = start + anchor.exact.length;
    const first = nodeAt(start);
    const last = nodeAt(end - 1);
    if (!first || !last) return null;

    const range = document.createRange();
    range.setStart(first.node, start - first.start);
    range.setEnd(last.node, end - last.start);
    return range;
  };
}

const normalName = "comp0-text-review";
const activeName = "comp0-text-review-active";

// One document can have several passages sharing both highlight names. Only
// move the two affected ranges on selection, and remove only our own on teardown.
export function paintRanges(document: Document, ranges: ReadonlyMap<string, Range>) {
  const view = document.defaultView;
  const registry = view?.CSS?.highlights;
  const Highlight = view?.Highlight;
  if (!registry || !Highlight || !ranges.size) return;

  const add = (name: string, entries: Iterable<Range>) => {
    const current = registry.get(name);
    const highlight = current ?? new Highlight();
    // Fill a new highlight before registering it. Firefox otherwise updates
    // the painted selection for every individual range.
    for (const range of entries) highlight.add(range);
    if (!current) {
      if (name === activeName) highlight.priority = 1;
      registry.set(name, highlight);
    }
  };
  const remove = (name: string, range: Range) => {
    const highlight = registry.get(name);
    if (highlight?.delete(range) && !highlight.size) registry.delete(name);
  };
  add(normalName, ranges.values());
  let active: Range | undefined;
  return {
    select(value: string | null) {
      const next = value === null ? undefined : ranges.get(value);
      if (next === active) return;
      if (active) {
        remove(activeName, active);
        add(normalName, [active]);
      }
      if (next) {
        remove(normalName, next);
        add(activeName, [next]);
      }
      active = next;
    },
    clear() {
      if (active) remove(activeName, active);
      const normal = registry.get(normalName);
      if (!normal) return;
      // Detach before clearing a large batch. Preserve any other owner's ranges.
      if (normal.size === ranges.size - Number(!!active)) {
        let ownsAll = true;
        for (const range of ranges.values()) {
          if (range !== active && !normal.has(range)) {
            ownsAll = false;
            break;
          }
        }
        if (ownsAll) {
          registry.delete(normalName);
          normal.clear();
          return;
        }
      }
      // Firefox repaints a registered highlight on each deletion. Batch shared
      // cleanup only when re-registering cannot change equal-priority paint order.
      const selected = registry.get(activeName);
      const detach =
        ranges.size > 8 &&
        registry.size === 1 + Number(!!selected) &&
        normal.priority !== selected?.priority;
      if (detach) registry.delete(normalName);
      for (const range of ranges.values()) normal.delete(range);
      if (!normal.size) registry.delete(normalName);
      else if (detach) registry.set(normalName, normal);
    },
  };
}

// Keep the geometry fallback for older engines, shadow trees and passages
// whose highlights are not registered or have not painted yet.
export function rangesAtPoint(content: HTMLElement, x: number, y: number) {
  const document = content.ownerDocument;
  if (content.getRootNode() !== document) return;
  const registry = document.defaultView?.CSS?.highlights as
    | (HighlightRegistry & {
        highlightsFromPoint?: (
          x: number,
          y: number,
        ) => { highlight: Highlight; ranges: AbstractRange[] }[];
      })
    | undefined;
  const hits = registry?.highlightsFromPoint?.(x, y);
  if (!hits?.length || !registry) return;
  const normal = registry.get(normalName);
  const active = registry.get(activeName);
  const ranges = new Set<AbstractRange>();
  for (const hit of hits) {
    if (hit.highlight !== normal && hit.highlight !== active) continue;
    for (const range of hit.ranges) ranges.add(range);
  }
  if (ranges.size) return ranges;
}

export function revealRange(range: Range) {
  const start = range.startContainer.parentElement;
  const view = start?.ownerDocument.defaultView;
  if (!start || !view) return;
  start.scrollIntoView?.({ block: "nearest", inline: "nearest" });

  // Scroll to the selected line inside each ancestor, using its visible client box.
  for (let element: HTMLElement | null = start; element; element = element.parentElement) {
    const { overflowX, overflowY } = view.getComputedStyle(element);
    const horizontal = /auto|scroll/.test(overflowX);
    const vertical = /auto|scroll/.test(overflowY);
    if (!horizontal && !vertical) continue;
    const line = range.getClientRects()[0];
    if (!line) break;
    const bounds = element.getBoundingClientRect();
    const left = bounds.left + element.clientLeft;
    const top = bounds.top + element.clientTop;
    if (horizontal) element.scrollLeft += horizontalReveal(line, left, left + element.clientWidth);
    if (vertical && (line.top < top || line.bottom > top + element.clientHeight)) {
      element.scrollTop += line.top - top - element.clientHeight / 3;
    }
  }
  const line = range.getClientRects()[0];
  if (!line) return;
  const vertical = line.top < 0 || line.bottom > view.innerHeight;
  const horizontal = horizontalReveal(line, 0, view.innerWidth);
  if (vertical || horizontal)
    view.scrollBy(horizontal, vertical ? line.top - view.innerHeight / 3 : 0);
}

function horizontalReveal(line: DOMRect, left: number, right: number) {
  if (line.left < left) return line.left - left;
  if (line.right > right) return Math.min(line.right - right, line.left - left);
  return 0;
}
