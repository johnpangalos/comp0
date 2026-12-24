import type { ReactNode } from "react";
import type { ComponentDoc } from "../../content/types.js";
import { ShapeDrawing } from "./ShapeDrawing.js";
import { takeApart } from "./take-apart.js";
import { TakeApart } from "./TakeApart.js";

type PartsDrawingProps = {
  doc: Pick<ComponentDoc, "slug" | "title" | "parts">;
  /** A live example that shares the panel with the parts list. */
  children?: ReactNode;
};

/** The orange panel on every component page: a take-apart drawing, or a flat one for a single part. */
export function PartsDrawing({ doc, children }: PartsDrawingProps) {
  const { slug, title } = doc;
  const parts = doc.parts.map(({ name, description, optional }) => ({
    name,
    description,
    optional,
  }));
  const scene = takeApart(slug, doc.parts);
  if (scene) {
    // Keyed so a chosen part, or a closed drawing, does not carry over to the next page.
    return (
      <TakeApart key={slug} parts={parts} scene={scene} title={title}>
        {children}
      </TakeApart>
    );
  }
  return (
    <div className="@container">
      <div className="grid overflow-hidden rounded-2xl @4xl:grid-cols-[9fr_8fr]">
        <div className="grid place-items-center bg-teal-400 p-6 text-zinc-950 [--drawing-paper:var(--color-white)]">
          <ShapeDrawing className="w-full max-w-md" slug={slug} />
        </div>
        <div className="flex min-w-0 flex-col justify-center gap-6 bg-white p-4 sm:p-6 dark:bg-zinc-800">
          {children && <div className="max-sm:-mx-2 [&>.docs-example]:px-3">{children}</div>}
          {parts.map((part) => (
            <div className="p-2 text-zinc-950 dark:text-white" key={part.name}>
              <p className="text-lg/6 font-semibold">{part.name}</p>
              <p className="text-base/snug">{part.description} One part, nothing to assemble.</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
