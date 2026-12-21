"use client";

import { ExampleSkeleton } from "./ExampleSkeleton.js";
import { Suspense, useEffect, useRef } from "react";
import { exampleRegistry } from "../../examples/registry.js";
import { cn } from "./cn.js";
import { observePreview } from "./preview-fit.js";

type ComponentPreviewProps = {
  slug: string;
  className?: string | undefined;
};

// A photo-like thumbnail of a component: the real example rendered inert at a
// phone-like width, then shrunk and centered to fit a fixed-aspect frame.
// Examples too tall to stay legible show their top and fade out.
export function ComponentPreview({ slug, className }: ComponentPreviewProps) {
  const frame = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frameElement = frame.current;
    const stageElement = stage.current;
    if (!frameElement || !stageElement) return;
    // The stage changes size when the lazy example arrives and when its media loads.
    return observePreview(frameElement, stageElement);
  }, []);

  const Example = exampleRegistry[slug];
  if (!Example) return null;
  return (
    <div
      aria-hidden="true"
      inert
      className={cn(
        `
          pointer-events-none aspect-[16/10] w-full overflow-hidden rounded-lg
          bg-white ring-1 ring-zinc-950/10 select-none
          dark:bg-zinc-900 dark:ring-white/10
        `,
        className,
      )}
    >
      <div ref={frame} className="relative size-full data-cropped:mask-b-from-80%">
        <div ref={stage} className="docs-reveal absolute top-0 left-0 w-80 origin-top-left">
          <Suspense fallback={<ExampleSkeleton slug={slug} />}>
            <Example />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
