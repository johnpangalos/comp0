import { DrawingCard } from "../../components/drawing/index.js";
import { componentBySlug } from "../../content/index.js";

export type ShapeWallProps = {
  className?: string | undefined;
};

const featured = [
  "date-range-picker",
  "messages",
  "dialog",
  "column-chart",
  "tree",
  "slider",
  "tabs",
  "text-review",
  "composer",
  "inventory",
  "switch",
  "menu",
];

export function ShapeWall({ className }: ShapeWallProps) {
  return (
    <section className={className}>
      <h2 className="max-w-[14ch] font-display text-5xl/[0.92] font-bold text-balance text-zinc-950 sm:text-7xl/[0.92] dark:text-white">
        Recognise it by its shape
      </h2>
      <ul className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6" role="list">
        {featured.map((slug) => {
          const component = componentBySlug.get(slug);
          if (!component) return null;
          return (
            <li key={slug}>
              <DrawingCard slug={slug} title={component.title} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
