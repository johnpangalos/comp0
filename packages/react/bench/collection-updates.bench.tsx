import { expect, it } from "vitest";
import {
  Autocomplete,
  Carousel,
  CarouselSlide,
  CarouselViewport,
  ListBox,
  ListBoxOption,
  SankeyChart,
  SankeyChartPlot,
  Steps,
  StepsItem,
  StepsList,
  Tree,
  TreeItem,
} from "../src/index.js";
import { median, mountMeasured, report, type Row } from "./measure.js";

const filter = (text: string, query: string) => text.endsWith(query);

function sample(size: number) {
  const view = mountMeasured();
  const items = Array.from({ length: size }, (_, i) => String(i));
  const options = (
    <ListBox aria-label="Items">
      {items.map((value) => (
        <ListBoxOption key={value} value={value}>
          {value}
        </ListBoxOption>
      ))}
    </ListBox>
  );
  const search = (query: string) => (
    <Autocomplete filter={filter} inputValue={query}>
      {options}
    </Autocomplete>
  );
  view.render(search(""));
  const narrow = view.render(search("9"));
  expect(view.container.querySelectorAll('[role="option"]')).toHaveLength(size / 10);
  const clear = view.render(search(""));
  expect(view.container.querySelectorAll('[role="option"]')).toHaveLength(size);
  view.unmount();

  const list = mountMeasured();
  list.render(options);
  const remove = list.render(
    <ListBox aria-label="Items">
      {items.slice(size * 0.9).map((value) => (
        <ListBoxOption key={value} value={value}>
          {value}
        </ListBoxOption>
      ))}
    </ListBox>,
  );
  expect(list.container.querySelectorAll('[role=option][tabindex="0"]')).toHaveLength(1);
  const restore = list.render(options);
  list.unmount();

  const chart = mountMeasured();
  const nodes = items.map((id) => ({ id, label: id }));
  const links = items.slice(10).flatMap((target, i) =>
    Array.from({ length: 10 }, (_, column) => ({
      source: items[Math.floor(i / 10) * 10 + column]!,
      target,
      value: 1,
    })),
  );
  const sankey = chart.render(
    <SankeyChart nodes={nodes} links={links} nodeLabel="Stage" valueLabel="Value">
      <SankeyChartPlot aria-label="Flow" />
    </SankeyChart>,
  );
  expect(chart.container.querySelectorAll('[data-comp0="sankey-chart-links"] path')).toHaveLength(
    links.length,
  );
  chart.unmount();
  const reversed = mountMeasured();
  const reverseSankey = reversed.render(
    <SankeyChart nodes={nodes} links={[...links].reverse()} nodeLabel="Stage" valueLabel="Value">
      <SankeyChartPlot aria-label="Reverse link order" />
    </SankeyChart>,
  );
  expect(
    reversed.container.querySelectorAll('[data-comp0="sankey-chart-links"] path'),
  ).toHaveLength(links.length);
  reversed.unmount();

  const tree = mountMeasured();
  tree.render(
    <Tree aria-label="Items">
      {items.map((value) => (
        <TreeItem key={value} value={value}>
          {value}
        </TreeItem>
      ))}
    </Tree>,
  );
  const closeTree = tree.unmount();

  const carousel = mountMeasured();
  carousel.render(
    <Carousel aria-label="Items">
      <CarouselViewport>
        {items.map((value) => (
          <CarouselSlide key={value}>{value}</CarouselSlide>
        ))}
      </CarouselViewport>
    </Carousel>,
  );
  const closeCarousel = carousel.unmount();

  const steps = mountMeasured();
  steps.render(
    <Steps>
      <StepsList>
        {items.map((value) => (
          <StepsItem key={value} value={value}>
            {value}
          </StepsItem>
        ))}
      </StepsList>
    </Steps>,
  );
  return {
    "Autocomplete filter to 10%": narrow,
    "Autocomplete clear filter": clear,
    "ListBox remove 90%": remove,
    "ListBox restore": restore,
    "Sankey dense mount": sankey,
    "Sankey reversed links": reverseSankey,
    "Tree unmount": closeTree,
    "Carousel unmount": closeCarousel,
    "Steps unmount": steps.unmount(),
  };
}

it("measures bulk collection updates", { timeout: 600_000 }, () => {
  const rows: Row[] = [];
  for (const size of [100, 500, 1000]) {
    const warmup = sample(size);
    const samples = Array.from({ length: 5 }, () => sample(size));
    for (const scenario of Object.keys(warmup) as (keyof typeof warmup)[]) {
      rows.push({ scenario, size, ...median(samples.map((result) => result[scenario])) });
    }
  }
  report("Collection updates", rows);
});
