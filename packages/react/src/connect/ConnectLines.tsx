import { useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { useComposedRefs } from "@comp0/core";
import { useStoreSelector } from "../internal/value-store.js";
import { connectPortKey, useConnectContext } from "./connect-shared.js";

function pointAt(
  element: HTMLElement,
  edge: "left" | "right",
  matrix: DOMMatrix,
  boxes: Map<HTMLElement, DOMRect>,
) {
  let box = boxes.get(element);
  if (!box) {
    box = element.getBoundingClientRect();
    boxes.set(element, box);
  }
  return new DOMPoint(box[edge], box.top + box.height / 2).matrixTransform(matrix);
}

function wire(start: DOMPoint, end: DOMPoint) {
  const bend = Math.abs(end.x - start.x) / 2;
  return `M ${start.x} ${start.y} C ${start.x + bend} ${start.y}, ${end.x - bend} ${end.y}, ${end.x} ${end.y}`;
}

export type ConnectLinesProps = Omit<ComponentProps<"svg">, "children">;

export function ConnectLines({ ref, ...props }: ConnectLinesProps) {
  const {
    connections,
    directory,
    portCollection,
    element: elementStore,
    drag,
  } = useConnectContext("ConnectLines");
  const element = useStoreSelector(elementStore, (value) => value);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const composedRef = useComposedRefs(ref, svgRef);
  const [paths, setPaths] = useState<{ from: string; to: string; d: string }[]>([]);
  const [preview, setPreview] = useState<{ d: string; tip: DOMPoint | null } | null>(null);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!element || !svg) return;
    const window = element.ownerDocument.defaultView!;
    let frame = 0;
    let layoutChanged = true;
    const observed = new Set<Element>();
    function measure() {
      frame = 0;
      const matrix = svg!.getScreenCTM()?.inverse();
      if (!matrix) return;
      const boxes = new Map<HTMLElement, DOMRect>();
      const active = drag.get();
      if (active) {
        const start = pointAt(active.output.element, "right", matrix, boxes);
        const end = active.target
          ? pointAt(active.target.anchor, "left", matrix, boxes)
          : new DOMPoint(active.x, active.y).matrixTransform(matrix);
        setPreview({ d: wire(start, end), tip: active.target ? null : end });
      } else {
        setPreview(null);
      }
      // Moving the free end doesn't require remeasuring the committed wires.
      if (!layoutChanged) return;
      layoutChanged = false;
      const currentConnections = connections.get().connections;
      const next: { from: string; to: string; d: string }[] = [];
      for (let i = 0; i < currentConnections.length; i += 1) {
        const { from, to } = currentConnections[i]!;
        const output = portCollection.get(connectPortKey("output", from));
        const input = portCollection.get(connectPortKey("input", to));
        if (!output || !input) continue;
        const start = pointAt(output.element, "right", matrix, boxes);
        const end = pointAt(input.anchor, "left", matrix, boxes);
        next.push({ from, to, d: wire(start, end) });
      }
      setPaths((previous) => {
        if (
          previous.length === next.length &&
          previous.every(
            (path, index) =>
              path.from === next[index]!.from &&
              path.to === next[index]!.to &&
              path.d === next[index]!.d,
          )
        )
          return previous;
        return next;
      });
    }
    function scheduleFrame() {
      if (!frame) frame = window.requestAnimationFrame(measure);
    }
    function schedule() {
      layoutChanged = true;
      scheduleFrame();
    }
    const resize = new ResizeObserver(schedule);
    resize.observe(element);
    function syncObservedPorts() {
      const nextObserved = new Set<Element>();
      for (const port of directory.get().ports) {
        nextObserved.add(port.element);
        nextObserved.add(port.anchor);
      }
      for (const target of observed) {
        if (!nextObserved.has(target)) {
          resize.unobserve(target);
          observed.delete(target);
        }
      }
      for (const target of nextObserved) {
        if (!observed.has(target)) {
          resize.observe(target);
          observed.add(target);
        }
      }
      schedule();
    }
    const unsubscribeDrag = drag.subscribe(scheduleFrame);
    const unsubscribeConnections = connections.subscribe(schedule);
    const unsubscribeDirectory = directory.subscribe(syncObservedPorts);
    const mutation = new MutationObserver((records) => {
      if (records.some((record) => !svg.contains(record.target))) schedule();
    });
    mutation.observe(element, {
      subtree: true,
      attributes: true,
      childList: true,
      characterData: true,
    });
    window.addEventListener("resize", schedule);
    element.ownerDocument.addEventListener("scroll", schedule, true);
    syncObservedPorts();
    return () => {
      unsubscribeDrag();
      unsubscribeConnections();
      unsubscribeDirectory();
      resize.disconnect();
      mutation.disconnect();
      window.removeEventListener("resize", schedule);
      element.ownerDocument.removeEventListener("scroll", schedule, true);
      window.cancelAnimationFrame(frame);
    };
  }, [connections, directory, portCollection, element, drag]);

  return (
    <svg
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      data-comp0="connect-lines"
      {...props}
      ref={composedRef}
      aria-hidden="true"
      focusable="false"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        overflow: "visible",
        ...props.style,
        pointerEvents: "none",
      }}
    >
      {paths.map((path) => (
        <path key={path.to} data-from={path.from} data-to={path.to} d={path.d} />
      ))}
      {preview && (
        <path data-preview="" d={preview.d} strokeDasharray="5 5" strokeLinecap="round" />
      )}
      {preview?.tip && (
        <circle data-preview="" cx={preview.tip.x} cy={preview.tip.y} r={4} fill="currentColor" />
      )}
    </svg>
  );
}
