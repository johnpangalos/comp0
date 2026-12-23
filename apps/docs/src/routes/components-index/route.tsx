import { DrawingCard } from "../../components/drawing/index.js";
import { componentGroups, components } from "../../content/index.js";

export function meta() {
  return [
    { title: "Components · comp0" },
    {
      name: "description",
      content:
        "Browse comp0 components with anatomy, examples, keyboard behavior, and form contracts.",
    },
  ];
}

export function ServerComponent() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
      <header>
        <h1 className="font-display text-6xl/[0.9] font-bold tracking-tight text-balance text-zinc-950 sm:text-7xl/[0.9] dark:text-white">
          Components
        </h1>
        <p className="mt-5 max-w-[52ch] text-xl/7 text-pretty text-zinc-950 dark:text-white">
          {components.length} patterns, each taken apart with a live example, a drawing of its
          parts, exact keyboard controls, and a recipe you can copy one piece at a time.
        </p>
      </header>

      <div className="mt-14 grid gap-14">
        {componentGroups.map((group) => (
          <section aria-labelledby={`group-${group.id}`} key={group.id}>
            <h2
              className="font-display text-4xl/[0.95] font-bold text-zinc-950 sm:text-5xl/[0.95] dark:text-white"
              id={`group-${group.id}`}
            >
              {group.title}
            </h2>
            <p className="mt-2 max-w-[62ch] text-base/7 text-pretty text-zinc-600 dark:text-zinc-300">
              {group.description}
            </p>
            <ul className="mt-6 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3" role="list">
              {group.components.map((component) => (
                <li key={component.slug}>
                  <DrawingCard slug={component.slug} title={component.title}>
                    <span className="mt-1 text-base/snug text-pretty">{component.summary}</span>
                  </DrawingCard>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
