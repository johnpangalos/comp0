import { Controls } from "./Controls.js";
import { HomeHero } from "./HomeHero.js";
import { OpenTheBox } from "./OpenTheBox.js";
import { PartsIndex } from "./PartsIndex.js";
import { ShapeWall } from "./ShapeWall.js";

export function meta() {
  return [
    { title: "comp0 · Headless React components" },
    {
      name: "description",
      content:
        "Headless React components, drawn part by part, with real examples and exact keyboard guides.",
    },
  ];
}

export function ServerComponent() {
  return (
    <>
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-20 px-4 pt-6 pb-20 sm:gap-28 sm:px-6 sm:pt-10 sm:pb-28 lg:px-10">
        <HomeHero />
        <ShapeWall />
        <Controls />
        <PartsIndex />
      </div>
      <OpenTheBox />
    </>
  );
}
