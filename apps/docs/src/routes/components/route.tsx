import { Link } from "react-router";
import {
  ApiReference,
  Callout,
  CodeBlock,
  KeyboardGuide,
  LiveExample,
  StateHooks,
  StepList,
} from "../../components/teaching/index.js";
import { DrawingCard, PartsDrawing } from "../../components/drawing/index.js";
import { componentBySlug, componentGroups, components } from "../../content/index.js";
import { getExampleSource } from "../../examples/sources.js";
import { ComponentOutline } from "./ComponentOutline.js";
import { ComponentSection } from "./ComponentSection.js";

type ComponentRouteProps = {
  params: { slug?: string | undefined };
};

type ComponentRouteLoaderData = {
  description: string | undefined;
  title: string;
};

export function loader({ params }: ComponentRouteProps): ComponentRouteLoaderData {
  const doc = params.slug ? componentBySlug.get(params.slug) : undefined;
  if (!doc) return { description: undefined, title: "Component not found" };
  return { description: doc.summary, title: doc.title };
}

export function meta({ loaderData }: { loaderData: ComponentRouteLoaderData }) {
  return [
    { title: `${loaderData.title} · comp0 component guide` },
    { name: "description", content: loaderData.description },
  ];
}

export function ServerComponent({ params }: ComponentRouteProps) {
  const { slug } = params;
  const doc = slug ? componentBySlug.get(slug) : undefined;

  if (!doc) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-10">
        <p className="text-base/7 font-medium text-zinc-500 sm:text-sm/6 dark:text-zinc-400">
          Component not found
        </p>
        <h1 className="mt-2 font-display text-6xl/[0.9] font-bold tracking-tight text-balance text-zinc-950 sm:text-7xl/[0.9] dark:text-white">
          That part is not in the public toolbox.
        </h1>
        <p className="mt-4 max-w-[48ch] text-base/7 text-pretty text-zinc-600 dark:text-zinc-300">
          Open the component index to see every documented pattern in the public API.
        </p>
        <Link
          className="mt-8 inline-flex rounded-lg bg-teal-700 px-3 py-2.5 text-base/7 font-medium text-white ring-1 ring-teal-700 outline-none hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:text-sm/6 dark:bg-teal-400 dark:text-zinc-950 dark:ring-teal-400 dark:hover:bg-teal-300 dark:focus-visible:outline-teal-400"
          to="/components"
        >
          Browse components
        </Link>
      </div>
    );
  }

  const group = componentGroups.find((candidate) => candidate.id === doc.group);
  const index = components.indexOf(doc);
  const previous = components[index - 1];
  const next = components[index + 1];
  let keyboardLesson = (
    <Callout title="Nothing to press">
      <p>This helper is not interactive, so it does not add a keyboard contract.</p>
    </Callout>
  );
  if (doc.keyboard.length > 0) keyboardLesson = <KeyboardGuide actions={doc.keyboard} />;
  let stylingLesson = (
    <Callout title="Native styling only">
      <p>This component does not add a custom state hook. Style its native element directly.</p>
    </Callout>
  );
  if (doc.stateHooks.length > 0) {
    stylingLesson = <StateHooks hooks={doc.stateHooks} parts={doc.parts} />;
  }

  // Fields, actions and pickers are narrow enough to sit in the drawing's panel; charts and
  // collections need the full width of the Example section.
  const besideDrawing = doc.group !== "charts" && doc.group !== "navigation";

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-x-12 px-4 pt-6 pb-12 sm:px-6 sm:pt-10 sm:pb-16 lg:px-10 xl:grid-cols-[minmax(0,1fr)_11rem]">
      <article className="contents">
        <header className="flex flex-wrap items-end justify-between gap-x-14 gap-y-8 xl:col-span-2">
          <div className="min-w-0">
            <p className="text-lg/7 font-medium text-zinc-500 dark:text-zinc-400">{group?.title}</p>
            <h1 className="mt-3 max-w-[9ch] font-display text-[clamp(4rem,13vw,10rem)]/[0.82] font-bold tracking-tight text-zinc-950 dark:text-white">
              {doc.title}
            </h1>
          </div>
          <div className="max-w-[26rem] text-zinc-950 dark:text-white">
            <p className="text-xl/7 text-pretty">{doc.summary}</p>
            <p className="mt-2.5 text-lg/7 text-pretty">
              <strong className="font-semibold">When to use it:</strong> {doc.whenToUse}
            </p>
          </div>
        </header>
        <section
          aria-labelledby="anatomy-title"
          className="mt-8 min-w-0 scroll-mt-24 sm:mt-11 xl:col-span-2"
          id="anatomy"
        >
          <h2 className="sr-only" id="anatomy-title">
            Anatomy
          </h2>
          <PartsDrawing doc={doc}>{besideDrawing && <LiveExample slug={doc.slug} />}</PartsDrawing>
        </section>
        <ComponentOutline className="mt-8 xl:hidden" compact key={doc.slug} title={doc.title} />

        <div className="mt-16 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-16 sm:gap-20">
          <ComponentSection id="example" title="Example">
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
              {!besideDrawing && <LiveExample slug={doc.slug} />}
              <CodeBlock
                code={getExampleSource(doc.slug) ?? doc.exampleSource}
                title={`${doc.title}.tsx`}
              />
            </div>
            {doc.moreExamples?.map((variant) => {
              const variantSource = getExampleSource(`${doc.slug}.${variant.id}`);
              if (!variantSource) return null;
              return (
                <section className="mt-10" key={variant.id}>
                  <h3 className="text-base font-semibold text-zinc-950 dark:text-white">
                    {variant.title}
                  </h3>
                  <p className="mt-1 max-w-[66ch] text-base/7 text-pretty text-zinc-600 dark:text-zinc-300">
                    {variant.description}
                  </p>
                  <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
                    <LiveExample slug={`${doc.slug}.${variant.id}`} title={variant.title} />
                    <CodeBlock code={variantSource} title={`${doc.slug}.${variant.id}.tsx`} />
                  </div>
                </section>
              );
            })}
          </ComponentSection>

          <ComponentSection id="build" title="Step by step">
            <StepList steps={doc.steps} />
          </ComponentSection>

          <ComponentSection id="keyboard" title="Keyboard">
            {keyboardLesson}
          </ComponentSection>

          <ComponentSection description={doc.form} id="contract" title="Forms and accessibility">
            <h3 className="text-base font-semibold text-zinc-950 dark:text-white">
              Accessibility checklist
            </h3>
            <ul className="mt-3 grid gap-3" role="list">
              {doc.accessibility.map((item) => (
                <li
                  className="flex items-start gap-3 text-base/7 text-zinc-600 dark:text-zinc-300"
                  key={item}
                >
                  <span
                    aria-hidden="true"
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-teal-600 dark:bg-teal-400"
                  />
                  <span className="min-w-0">{item}</span>
                </li>
              ))}
            </ul>
          </ComponentSection>

          <ComponentSection id="api" title="API reference">
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8">
              <ApiReference imports={doc.imports} parts={doc.parts} />
              {stylingLesson}
            </div>
          </ComponentSection>
          {doc.related.length > 0 && (
            <section>
              <h2 className="font-display text-4xl/[0.95] font-bold text-zinc-950 dark:text-white">
                Keep exploring
              </h2>
              <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="list">
                {doc.related.map((relatedSlug) => {
                  const related = componentBySlug.get(relatedSlug);
                  if (!related) return null;
                  return (
                    <li key={related.slug}>
                      <DrawingCard slug={related.slug} title={related.title} />
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <nav aria-label="Lesson navigation" className="grid grid-cols-2 gap-2.5">
            {previous && (
              <DrawingCard eyebrow="Previous" slug={previous.slug} title={previous.title} />
            )}
            {next && (
              <div className="col-start-2">
                <DrawingCard eyebrow="Next" slug={next.slug} title={next.title} />
              </div>
            )}
          </nav>
        </div>
      </article>
      <aside className="mt-16 hidden xl:block">
        <ComponentOutline className="sticky top-24" key={doc.slug} title={doc.title} />
      </aside>
    </div>
  );
}
