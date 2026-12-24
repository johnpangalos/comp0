import { act, type ReactElement } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { BarChart, BarChartPlot, BarChartBar } from "../bar-chart/index.js";
import { BoxPlotChart, BoxPlotChartPlot, BoxPlotChartBox } from "../boxplot-chart/index.js";
import {
  CandlestickChart,
  CandlestickChartPlot,
  CandlestickChartCandle,
} from "../candlestick-chart/index.js";
import { ColumnChart, ColumnChartPlot, ColumnChartColumn } from "../column-chart/index.js";
import { HeatmapChart, HeatmapChartPlot, HeatmapChartCell } from "../heatmap-chart/index.js";
import { LineChart, LineChartPlot, LineChartPoint } from "../line-chart/index.js";
import {
  LollipopChart,
  LollipopChartPlot,
  LollipopChartLollipop,
} from "../lollipop-chart/index.js";
import { MapChart, MapChartPlot, MapChartRegion } from "../map-chart/index.js";
import {
  OpenToCloseChart,
  OpenToCloseChartPlot,
  OpenToCloseChartRange,
} from "../open-to-close-chart/index.js";
import { PieChart, PieChartPlot, PieChartSlice } from "../pie-chart/index.js";
import { ScatterChart, ScatterChartPlot, ScatterChartPoint } from "../scatter-chart/index.js";
import {
  StackedBarChart,
  StackedBarChartPlot,
  StackedBarChartSegment,
} from "../stacked-bar-chart/index.js";

type PlotCase = {
  name: string;
  plot: string;
  marks: string[];
  /** The key that moves to the second mark, for the charts chart.navigation.test.tsx leaves out. */
  next?: string;
  chart: ReactElement;
};

const cases: PlotCase[] = [
  {
    name: "BarChart",
    plot: "Horizontal bar chart comparing performance against target",
    marks: [
      "Measure: Reliability, Target met: 96%",
      "Measure: Accessibility, Target met: 91%",
      "Measure: Rendering, Target met: 78%",
    ],
    chart: (
      <BarChart
        values={[
          { label: "Reliability", value: 96 },
          { label: "Accessibility", value: 91 },
          { label: "Rendering", value: 78 },
        ]}
        categoryLabel="Measure"
        valueLabel="Target met"
        formatValue={(value) => `${value}%`}
      >
        <BarChartPlot aria-label="Horizontal bar chart comparing performance against target">
          {(bar) => (
            <BarChartBar bar={bar}>
              <path d="M0 0h1v1z" />
            </BarChartBar>
          )}
        </BarChartPlot>
      </BarChart>
    ),
  },
  {
    name: "BoxPlotChart",
    plot: "Box plot chart comparing response-time spread",
    marks: [
      "Operation: Read, Response time min: 90 ms, Response time first quartile: 120 ms, Response time median: 150 ms, Response time third quartile: 190 ms, Response time max: 280 ms",
      "Operation: Write, Response time min: 110 ms, Response time first quartile: 145 ms, Response time median: 180 ms, Response time third quartile: 230 ms, Response time max: 340 ms",
      "Operation: Search, Response time min: 70 ms, Response time first quartile: 100 ms, Response time median: 130 ms, Response time third quartile: 170 ms, Response time max: 250 ms",
    ],
    next: "ArrowRight",
    chart: (
      <BoxPlotChart
        values={[
          { label: "Read", min: 90, q1: 120, median: 150, q3: 190, max: 280 },
          { label: "Write", min: 110, q1: 145, median: 180, q3: 230, max: 340 },
          { label: "Search", min: 70, q1: 100, median: 130, q3: 170, max: 250 },
        ]}
        categoryLabel="Operation"
        valueLabel="Response time"
        formatValue={(value) => `${value} ms`}
      >
        <BoxPlotChartPlot aria-label="Box plot chart comparing response-time spread">
          {(box) => (
            <BoxPlotChartBox box={box}>
              <path d="M0 0h1v1z" />
            </BoxPlotChartBox>
          )}
        </BoxPlotChartPlot>
      </BoxPlotChart>
    ),
  },
  {
    name: "CandlestickChart",
    plot: "Candlestick chart showing three days of share prices",
    marks: [
      "Trading day: Day 1, Open: $184, High: $192, Low: $181, Close: $190",
      "Trading day: Day 2, Open: $190, High: $194, Low: $186, Close: $188",
      "Trading day: Day 3, Open: $188, High: $197, Low: $187, Close: $195",
    ],
    next: "ArrowRight",
    chart: (
      <CandlestickChart
        values={[
          { x: 1, open: 184, high: 192, low: 181, close: 190 },
          { x: 2, open: 190, high: 194, low: 186, close: 188 },
          { x: 3, open: 188, high: 197, low: 187, close: 195 },
        ]}
        xLabel="Trading day"
        yLabel="Share price"
        formatX={(value) => `Day ${value}`}
        formatY={(value) => `$${value}`}
      >
        <CandlestickChartPlot aria-label="Candlestick chart showing three days of share prices">
          {(candle) => (
            <CandlestickChartCandle candle={candle}>
              <path d="M0 0h1v1z" />
            </CandlestickChartCandle>
          )}
        </CandlestickChartPlot>
      </CandlestickChart>
    ),
  },
  {
    name: "ColumnChart",
    plot: "Column chart comparing traffic share by source",
    marks: [
      "Source: Direct, Share: 42%",
      "Source: Search, Share: 31%",
      "Source: Social, Share: 9%",
    ],
    next: "ArrowRight",
    chart: (
      <ColumnChart
        values={[
          { label: "Direct", value: 42 },
          { label: "Search", value: 31 },
          { label: "Social", value: 9 },
        ]}
        categoryLabel="Source"
        valueLabel="Share"
        formatValue={(value) => `${value}%`}
      >
        <ColumnChartPlot aria-label="Column chart comparing traffic share by source">
          {(column) => (
            <ColumnChartColumn column={column}>
              <path d="M0 0h1v1z" />
            </ColumnChartColumn>
          )}
        </ColumnChartPlot>
      </ColumnChart>
    ),
  },
  {
    name: "HeatmapChart",
    plot: "Contribution heatmap by weekday and week",
    marks: [
      "Week: W1, Weekday: Mon, Contributions: 0 contributions",
      "Week: W2, Weekday: Mon, Contributions: 4 contributions",
      "Week: W1, Weekday: Tue, Contributions: 1 contribution",
      "Week: W2, Weekday: Tue, Contributions: 6 contributions",
    ],
    chart: (
      <HeatmapChart
        values={[
          { x: "W1", y: "Mon", value: 0 },
          { x: "W1", y: "Tue", value: 1 },
          { x: "W2", y: "Mon", value: 4 },
          { x: "W2", y: "Tue", value: 6 },
        ]}
        xLabel="Week"
        yLabel="Weekday"
        valueLabel="Contributions"
        formatValue={(value) => (value === 1 ? "1 contribution" : `${value} contributions`)}
      >
        <HeatmapChartPlot aria-label="Contribution heatmap by weekday and week">
          {(cell) => (
            <HeatmapChartCell cell={cell}>
              <path d="M0 0h1v1z" />
            </HeatmapChartCell>
          )}
        </HeatmapChartPlot>
      </HeatmapChart>
    ),
  },
  {
    name: "LineChart",
    plot: "Line chart showing quarterly revenue",
    marks: [
      "Quarter: Q1, Revenue: $18k",
      "Quarter: Q2, Revenue: $31k",
      "Quarter: Q3, Revenue: $27k",
    ],
    chart: (
      <LineChart
        values={[
          { x: 1, y: 18 },
          { x: 2, y: 31 },
          { x: 3, y: 27 },
        ]}
        xLabel="Quarter"
        yLabel="Revenue"
        formatX={(value) => `Q${value}`}
        formatY={(value) => `$${value}k`}
      >
        <LineChartPlot aria-label="Line chart showing quarterly revenue">
          {({ path, points }) => (
            <>
              <path aria-hidden="true" d={path} />
              {points.map((point) => (
                <LineChartPoint key={point.index} point={point}>
                  <circle cx={point.x} cy={point.y} r="4" />
                </LineChartPoint>
              ))}
            </>
          )}
        </LineChartPlot>
      </LineChart>
    ),
  },
  {
    name: "LollipopChart",
    plot: "Lollipop chart comparing feature adoption",
    marks: [
      "Feature: Email, Adoption: 82%",
      "Feature: Calendar, Adoption: 64%",
      "Feature: Chat, Adoption: 35%",
    ],
    next: "ArrowDown",
    chart: (
      <LollipopChart
        values={[
          { label: "Email", value: 82 },
          { label: "Calendar", value: 64 },
          { label: "Chat", value: 35 },
        ]}
        categoryLabel="Feature"
        valueLabel="Adoption"
        formatValue={(value) => `${value}%`}
      >
        <LollipopChartPlot aria-label="Lollipop chart comparing feature adoption">
          {(lollipop) => (
            <LollipopChartLollipop lollipop={lollipop}>
              <path d="M0 0h1v1z" />
            </LollipopChartLollipop>
          )}
        </LollipopChartPlot>
      </LollipopChart>
    ),
  },
  {
    name: "MapChart",
    plot: "Map of illustrative state electoral votes by party",
    marks: [
      "US state: Washington — Democratic, Electoral votes: 12 electoral votes",
      "US state: Oregon — Democratic, Electoral votes: 8 electoral votes",
      "US state: Idaho — Republican, Electoral votes: 4 electoral votes",
    ],
    chart: (
      <MapChart
        values={[
          { id: "wa", label: "Washington — Democratic", value: 12 },
          { id: "or", label: "Oregon — Democratic", value: 8 },
          { id: "id", label: "Idaho — Republican", value: 4 },
        ]}
        regionLabel="US state"
        valueLabel="Electoral votes"
        formatValue={(value) => `${value} electoral votes`}
      >
        <MapChartPlot
          aria-label="Map of illustrative state electoral votes by party"
          viewBox="0 0 30 20"
          regions={[
            { id: "wa", d: "M0 0h10v8H0z", centerX: 5, centerY: 4 },
            { id: "or", d: "M0 8h10v8H0z", centerX: 5, centerY: 12 },
            { id: "id", d: "M10 4h8v12h-8z", centerX: 14, centerY: 11 },
          ]}
        >
          {(region) => (
            <MapChartRegion region={region}>
              <path d="M0 0h1v1z" />
            </MapChartRegion>
          )}
        </MapChartPlot>
      </MapChart>
    ),
  },
  {
    name: "OpenToCloseChart",
    plot: "Open-to-close chart showing three trading days",
    marks: [
      "Trading day: Day 1, Open: $98, Close: $104",
      "Trading day: Day 2, Open: $104, Close: $101",
      "Trading day: Day 3, Open: $101, Close: $110",
    ],
    next: "ArrowRight",
    chart: (
      <OpenToCloseChart
        values={[
          { x: 1, open: 98, close: 104 },
          { x: 2, open: 104, close: 101 },
          { x: 3, open: 101, close: 110 },
        ]}
        xLabel="Trading day"
        yLabel="Share price"
        formatX={(value) => `Day ${value}`}
        formatY={(value) => `$${value}`}
      >
        <OpenToCloseChartPlot aria-label="Open-to-close chart showing three trading days">
          {(range) => (
            <OpenToCloseChartRange range={range}>
              <path d="M0 0h1v1z" />
            </OpenToCloseChartRange>
          )}
        </OpenToCloseChartPlot>
      </OpenToCloseChart>
    ),
  },
  {
    name: "PieChart",
    plot: "Pie chart showing traffic share by source",
    marks: [
      "Source: Direct, Visits: 4,200, 42.0%",
      "Source: Search, Visits: 3,100, 31.0%",
      "Source: Social, Visits: 2,700, 27.0%",
    ],
    chart: (
      <PieChart
        values={[
          { label: "Direct", value: 4200 },
          { label: "Search", value: 3100 },
          { label: "Social", value: 2700 },
        ]}
        categoryLabel="Source"
        valueLabel="Visits"
        formatValue={(value) => value.toLocaleString("en-US")}
      >
        <PieChartPlot aria-label="Pie chart showing traffic share by source">
          {(slice) => (
            <PieChartSlice slice={slice}>
              <path d={slice.path} />
            </PieChartSlice>
          )}
        </PieChartPlot>
      </PieChart>
    ),
  },
  {
    name: "ScatterChart",
    plot: "Scatter chart comparing initiative impact and effort",
    marks: [
      "Search, Effort: 3/10, Impact: 8/10",
      "Checkout, Effort: 7/10, Impact: 9/10",
      "Reporting, Effort: 8/10, Impact: 4/10",
    ],
    chart: (
      <ScatterChart
        values={[
          { label: "Search", x: 3, y: 8 },
          { label: "Checkout", x: 7, y: 9 },
          { label: "Reporting", x: 8, y: 4 },
        ]}
        xLabel="Effort"
        yLabel="Impact"
        formatX={(value) => `${value}/10`}
        formatY={(value) => `${value}/10`}
      >
        <ScatterChartPlot aria-label="Scatter chart comparing initiative impact and effort">
          {(point) => (
            <ScatterChartPoint point={point}>
              <path d="M0 0h1v1z" />
            </ScatterChartPoint>
          )}
        </ScatterChartPlot>
      </ScatterChart>
    ),
  },
  {
    name: "StackedBarChart",
    plot: "Stacked horizontal bar chart comparing orders by channel and customer type",
    marks: [
      "Channel: Online, Segment: New, Orders: 48k",
      "Channel: Online, Segment: Returning, Orders: 72k",
      "Channel: Retail, Segment: New, Orders: 34k",
      "Channel: Retail, Segment: Returning, Orders: 51k",
    ],
    chart: (
      <StackedBarChart
        values={[
          {
            label: "Online",
            segments: [
              { label: "New", value: 48 },
              { label: "Returning", value: 72 },
            ],
          },
          {
            label: "Retail",
            segments: [
              { label: "New", value: 34 },
              { label: "Returning", value: 51 },
            ],
          },
        ]}
        categoryLabel="Channel"
        valueLabel="Orders"
        formatValue={(value) => `${value}k`}
      >
        <StackedBarChartPlot aria-label="Stacked horizontal bar chart comparing orders by channel and customer type">
          {(segment) => (
            <StackedBarChartSegment segment={segment}>
              <path d="M0 0h1v1z" />
            </StackedBarChartSegment>
          )}
        </StackedBarChartPlot>
      </StackedBarChart>
    ),
  },
];

describe("chart plots for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it.each(cases)(
    "reads the named plot of a $name and each value, and none of the drawing",
    async ({ chart, plot, marks }) => {
      const { container } = setup(chart);
      await act(() => virtual.start({ container }));
      for (let step = 0; step < 20; step++) {
        await act(() => virtual.next());
        if ((await virtual.lastSpokenPhrase()) === "end of figure") break;
      }
      const spoken = await virtual.spokenPhraseLog();
      const from = spoken.indexOf(`group, ${plot}`);
      expect(spoken.slice(from, from + marks.length + 2)).toEqual([
        `group, ${plot}`,
        ...marks.map((mark) => `image, ${mark}`),
        `end of group, ${plot}`,
      ]);
    },
  );

  it.each(cases.filter(({ next }) => next))(
    "says the value of a $name that an arrow key reaches",
    async ({ chart, marks, next }) => {
      const { container, user } = setup(chart);
      await act(() => virtual.start({ container }));
      await user.tab();
      expect(await virtual.lastSpokenPhrase()).toBe(`image, ${marks[0]}`);
      await user.keyboard(`{${next}}`);
      expect(await virtual.lastSpokenPhrase()).toBe(`image, ${marks[1]}`);
    },
  );
});
