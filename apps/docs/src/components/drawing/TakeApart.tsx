"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Slider, ToggleButton } from "@comp0/react";
import { lifted, pinRadius, type Plate, type Scene } from "./scene.js";
import { ShapePaths } from "./ShapePaths.js";

export type PartSummary = {
  name: string;
  description: string;
  optional?: boolean | undefined;
};

type TakeApartProps = {
  title: string;
  scene: Scene;
  parts: PartSummary[];
  /** A live example beside the drawing. Opening its surface pulls the sheets apart. */
  children?: ReactNode;
};

const ink = "var(--color-zinc-950)";
const paper = "var(--color-white)";

function Sheet({ plate, active }: { plate: Plate; active: boolean }) {
  const { outline, look, marks, texts, art, check } = plate;
  const inverted = (look === "ink") !== active;
  const line = inverted ? paper : ink;
  const fill = inverted ? ink : paper;
  const provider = look === "dash" && !inverted;
  return (
    <>
      <path
        d={outline}
        fill={fill}
        fillOpacity={provider ? 0.35 : undefined}
        stroke={ink}
        strokeDasharray={provider ? "7 6" : undefined}
      />
      <ShapePaths ink={line} paper={fill} shape={marks} />
      {texts.map(({ x, y, text }) => (
        <text fill={line} fontSize="18" fontWeight="600" key={text} x={x} y={y}>
          {text}
        </text>
      ))}
      {art && (
        <g transform={`translate(${art.x} ${art.y}) scale(${art.scale})`}>
          <ShapePaths ink={line} paper={fill} shape={art.shape} />
        </g>
      )}
      {check && (
        <>
          <circle cx={check.x} cy={check.y} fill="var(--color-teal-400)" r="11" stroke={ink} />
          <path d={`M${check.x - 5} ${check.y}l4 4 7-8`} stroke={ink} />
        </>
      )}
    </>
  );
}

type DrawingProps = {
  scene: Scene;
  apart: number;
  active: number | undefined;
  label: string;
};

function Drawing({ scene, apart, active, label }: DrawingProps) {
  const { view, plates, guides, pins } = scene;
  const sheets = [...new Set(plates.map((plate) => plate.z))];
  return (
    <svg
      aria-label={label}
      className="block max-h-[min(38rem,calc(100svh-12rem))] w-full @max-4xl:[@media(min-height:36rem)]:max-h-[30svh]"
      fill="none"
      role="img"
      strokeWidth="2.5"
      viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
    >
      {sheets.map((z) => (
        <g key={z}>
          {guides
            .filter((guide) => guide.to === z)
            .map(({ x, y, from }) => (
              <path
                d={`M${x} ${y + lifted(scene, from, apart)}V${y + lifted(scene, z, apart)}`}
                key={`${x} ${y}`}
                stroke={ink}
                strokeDasharray="2 6"
              />
            ))}
          <g transform={`translate(0 ${lifted(scene, z, apart)}) matrix(.866 .5 -.866 .5 0 0)`}>
            {plates
              .filter((plate) => plate.z === z)
              .map((plate) => (
                <Sheet active={plate.part === active} key={plate.outline} plate={plate} />
              ))}
          </g>
        </g>
      ))}
      {pins.map((pin) => {
        const y = pin.together + (pin.apart - pin.together) * apart;
        const isActive = pin.part === active;
        return (
          <g key={pin.part}>
            <path
              d={`M${pin.x} ${pin.y + lifted(scene, pin.z, apart)}L${pin.labelX} ${y}`}
              stroke={ink}
            />
            <circle
              cx={pin.labelX}
              cy={y}
              fill={isActive ? ink : paper}
              r={pinRadius}
              stroke={ink}
            />
            <text
              fill={isActive ? paper : ink}
              fontSize="19"
              fontWeight="600"
              textAnchor="middle"
              x={pin.labelX}
              y={y + 6.5}
            >
              {pin.part}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** A component drawn as stacked sheets that slide apart, with its numbered parts beside it. */
export function TakeApart({ title, scene, parts, children }: TakeApartProps) {
  const [distance, setDistance] = useState(100);
  const [active, setActive] = useState<number>();
  const example = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const current = useRef(100);

  function moveTo(next: number) {
    current.current = next;
    setDistance(next);
  }

  useEffect(() => {
    const host = example.current;
    if (!host) return;

    function glide(to: number) {
      cancelAnimationFrame(frame.current);
      const from = current.current;
      const start = performance.now();
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      function step(now: number) {
        const progress = still ? 1 : Math.min(1, Math.max(0, (now - start) / 320));
        const next = Math.round(from + (to - from) * (1 - (1 - progress) ** 3));
        current.current = next;
        setDistance(next);
        if (progress < 1) frame.current = requestAnimationFrame(step);
      }
      frame.current = requestAnimationFrame(step);
    }

    // The example is any component, so the drawing follows the one thing they all expose.
    const observer = new MutationObserver((records) => {
      const last = records.at(-1)?.target;
      if (last instanceof Element) glide(last.getAttribute("aria-expanded") === "true" ? 100 : 0);
    });
    observer.observe(host, { attributes: true, attributeFilter: ["aria-expanded"], subtree: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, []);

  return (
    <div className="@container">
      {/* The drawing stays in view until the parts list has scrolled past, so choosing a part always
          shows where it is. Stacked, the whole panel sticks, unless the screen is too short to
          leave room for the list. Clip, not hidden: a scroll container would hold it in place. */}
      <div className="isolate flex flex-col overflow-clip rounded-2xl @4xl:grid @4xl:grid-cols-[9fr_8fr]">
        <div className="z-10 flex min-w-0 flex-col justify-center bg-teal-400 p-3 text-zinc-950 sm:p-6 @max-4xl:[@media(min-height:36rem)]:sticky @max-4xl:[@media(min-height:36rem)]:top-16">
          <div className="min-w-0 @4xl:sticky @4xl:top-20">
            <Drawing
              active={active}
              apart={distance / 100}
              label={`${title} drawn as stacked sheets, one for each numbered part`}
              scene={scene}
            />
            <div className="mt-2 flex items-center gap-4 px-2 text-lg/7 font-semibold">
              <span aria-hidden="true">Together</span>
              <Slider
                aria-label="Distance between the parts"
                className="h-11 min-w-0 flex-1 cursor-pointer accent-zinc-950 outline-none focus-visible:outline-3 focus-visible:outline-zinc-950"
                onChange={(next) => {
                  cancelAnimationFrame(frame.current);
                  moveTo(next);
                }}
                value={distance}
              />
              <span aria-hidden="true">Apart</span>
            </div>
          </div>
        </div>
        <div className="flex min-w-0 flex-col justify-center gap-6 bg-white p-4 sm:p-6 dark:bg-zinc-800 @max-4xl:[@media(min-height:36rem)]:[&_:is(a,button,input,select,textarea,[tabindex])]:scroll-mt-[calc(30svh+7rem)]">
          {children && (
            <div className="max-sm:-mx-2 [&>.docs-example]:px-3" ref={example}>
              {children}
            </div>
          )}
          <ol className="grid gap-1" role="list">
            {parts.map((part, index) => (
              <li key={part.name}>
                <ToggleButton
                  className="flex w-full items-start gap-3.5 rounded-lg p-2 text-left text-zinc-950 outline-none hover:bg-zinc-200 focus-visible:outline-3 focus-visible:outline-zinc-950 data-selected:bg-zinc-950 data-selected:text-white dark:text-white dark:hover:bg-zinc-700 dark:focus-visible:outline-white dark:data-selected:bg-white dark:data-selected:text-zinc-950"
                  onChange={(selected) => setActive(selected ? index + 1 : undefined)}
                  selected={active === index + 1}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 text-base/none font-semibold tabular-nums">
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-lg/6 font-semibold wrap-anywhere">
                      {part.name}
                      {part.optional && <span className="font-normal"> (optional)</span>}
                    </span>
                    <span className="block text-base/snug">{part.description}</span>
                  </span>
                </ToggleButton>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
