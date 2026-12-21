type Box = { left: number; top: number; right: number; bottom: number };

const ownsItsBox = "svg, img, video, canvas, input, select, textarea, progress, meter, hr";

function intersect(a: Box, b: Box): Box {
  return {
    left: Math.max(a.left, b.left),
    top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
  };
}

function paintsItsBox(element: Element, style: CSSStyleDeclaration) {
  if (element.matches(ownsItsBox)) return true;
  if (style.backgroundImage !== "none" || style.boxShadow !== "none") return true;
  if (!/^(transparent|rgba\(0, 0, 0, 0\))$/.test(style.backgroundColor)) return true;
  return style.borderStyle !== "none" && style.borderWidth !== "0px";
}

/**
 * The smallest box around everything an element visibly paints: text, media,
 * controls, and filled or bordered boxes, cut off where a scroller clips them.
 * Layout boxes do not count, so a left-aligned button in a full-width column
 * measures as the button.
 */
export function inkBox(root: Element): Box | undefined {
  let ink: Box | undefined;
  let range: Range | null = null;

  function add(rect: Box, clip: Box) {
    const box = intersect(rect, clip);
    const width = box.right - box.left;
    const height = box.bottom - box.top;
    // A pixel or two in both directions is visually hidden text, not something to look at.
    if (width <= 0 || height <= 0 || (width <= 2 && height <= 2)) return;
    ink = {
      left: Math.min(ink?.left ?? Infinity, box.left),
      top: Math.min(ink?.top ?? Infinity, box.top),
      right: Math.max(ink?.right ?? -Infinity, box.right),
      bottom: Math.max(ink?.bottom ?? -Infinity, box.bottom),
    };
  }

  function visit(element: Element, clip: Box) {
    if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    if (paintsItsBox(element, style)) add(rect, clip);
    if (element.matches(ownsItsBox)) return;
    const inner = style.overflow === "visible" ? clip : intersect(rect, clip);
    for (const child of element.childNodes) {
      if (child instanceof Element) visit(child, inner);
      if (!(child instanceof Text) || !child.data.trim()) continue;
      if (!range) range = root.ownerDocument.createRange();
      range.selectNodeContents(child);
      add(range.getBoundingClientRect(), inner);
    }
  }

  const everywhere = { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity };
  for (const child of root.children) visit(child, everywhere);
  return ink;
}

const padding = 16;
const largest = 0.9;
/** Below this, text is too small to recognize; a taller example is cropped instead. */
const smallest = 0.55;

type PreviewMeasurement = {
  transform: string | null;
  cropped: boolean;
};

function measurePreview(frame: HTMLElement, stage: HTMLElement): PreviewMeasurement {
  const ink = inkBox(stage);
  if (!ink) return { transform: null, cropped: false };
  const origin = stage.getBoundingClientRect();
  const width = ink.right - ink.left;
  const height = ink.bottom - ink.top;
  const widthScale = Math.min(largest, (frame.clientWidth - padding * 2) / width);
  const heightScale = (frame.clientHeight - padding * 2) / height;
  const scale = Math.min(widthScale, Math.max(smallest, heightScale));
  const cropped = scale > heightScale;
  const x = (frame.clientWidth - width * scale) / 2 - (ink.left - origin.left) * scale;
  let y = (frame.clientHeight - height * scale) / 2;
  if (cropped) y = padding;
  y -= (ink.top - origin.top) * scale;
  return { transform: `translate(${x}px, ${y}px) scale(${scale})`, cropped };
}

/**
 * Centers and shrinks `stage` so its ink fits inside `frame`. An example too
 * tall to stay legible keeps its top edge and reports that it was cropped.
 */
export function fitPreview(frame: HTMLElement, stage: HTMLElement) {
  stage.style.transform = "none";
  const measured = measurePreview(frame, stage);
  if (measured.transform !== null) stage.style.transform = measured.transform;
  return { cropped: measured.cropped };
}

type PreviewTarget = { frame: HTMLElement; stage: HTMLElement };
type SharedPreviewObserver = {
  observer: ResizeObserver;
  targets: Map<Element, PreviewTarget>;
};

const sharedObservers = new WeakMap<Window, SharedPreviewObserver>();

function getSharedObserver(win: Window): SharedPreviewObserver | null {
  let shared = sharedObservers.get(win);
  if (shared) return shared;
  const ResizeObserverCtor = (win as Window & typeof globalThis).ResizeObserver;
  if (!ResizeObserverCtor) return null;
  const targets = new Map<Element, PreviewTarget>();
  // Batch reset/measure/apply across all resized cards in the same frame so a
  // grid of previews triggers one layout pass instead of N interleaved reads/writes.
  const observer = new ResizeObserverCtor((entries) => {
    const batch = new Set<PreviewTarget>();
    for (const entry of entries) {
      const target = targets.get(entry.target);
      if (target) batch.add(target);
    }
    if (batch.size === 0) return;
    const list = [...batch];
    for (let i = 0; i < list.length; i += 1) {
      list[i]!.stage.style.transform = "none";
    }
    const measurements: PreviewMeasurement[] = new Array(list.length);
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i]!;
      measurements[i] = measurePreview(item.frame, item.stage);
    }
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i]!;
      const measured = measurements[i]!;
      if (measured.transform !== null) item.stage.style.transform = measured.transform;
      item.frame.toggleAttribute("data-cropped", measured.cropped);
    }
  });
  shared = { observer, targets };
  sharedObservers.set(win, shared);
  return shared;
}

/** Shares one ResizeObserver across previews so concurrent updates batch layout reads and writes. */
export function observePreview(frame: HTMLElement, stage: HTMLElement) {
  const win = frame.ownerDocument.defaultView;
  if (!win) return () => {};
  const shared = getSharedObserver(win);
  if (!shared) return () => {};
  const target: PreviewTarget = { frame, stage };
  shared.targets.set(frame, target);
  shared.targets.set(stage, target);
  shared.observer.observe(frame);
  shared.observer.observe(stage);
  return () => {
    shared.observer.unobserve(frame);
    shared.observer.unobserve(stage);
    shared.targets.delete(frame);
    shared.targets.delete(stage);
  };
}
