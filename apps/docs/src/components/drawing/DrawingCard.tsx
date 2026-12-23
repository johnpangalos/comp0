import type { ReactNode } from "react";
import { Link } from "react-router";
import { ShapeDrawing } from "./ShapeDrawing.js";

type DrawingCardProps = {
  slug: string;
  title: string;
  /** What kind of card this is, read before the title ("Next"). */
  eyebrow?: string | undefined;
  children?: ReactNode;
};

/** A component as its flat drawing and name; the whole card is the link. */
export function DrawingCard({ slug, title, eyebrow, children }: DrawingCardProps) {
  return (
    <Link
      className="flex h-full min-w-0 flex-col rounded-lg bg-white p-4 text-zinc-950 outline-none [--drawing-paper:var(--color-white)] hover:bg-teal-400 hover:text-zinc-950 hover:[--drawing-paper:var(--color-teal-400)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:bg-zinc-800 dark:text-white dark:[--drawing-paper:var(--color-zinc-800)] dark:hover:bg-teal-400 dark:hover:text-zinc-950 dark:hover:[--drawing-paper:var(--color-teal-400)] dark:focus-visible:outline-white"
      to={`/components/${slug}`}
    >
      <ShapeDrawing className="mx-auto w-full max-w-48" slug={slug} />
      {eyebrow && <span className="mt-2 text-base/6">{eyebrow}</span>}
      <span className={`text-lg/6 font-semibold ${eyebrow ? "" : "mt-2"}`}>{title}</span>
      {children}
    </Link>
  );
}
