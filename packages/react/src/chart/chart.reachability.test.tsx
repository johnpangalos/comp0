import { act } from "react";
import { describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { MapChart } from "../map-chart/MapChart.js";
import { MapChartPlot, MapChartRegion } from "../map-chart/MapChartPlot.js";
import { HeatmapChart } from "../heatmap-chart/HeatmapChart.js";
import { HeatmapChartCell, HeatmapChartPlot } from "../heatmap-chart/HeatmapChartPlot.js";
import { SankeyChart } from "../sankey-chart/SankeyChart.js";
import { SankeyChartNode, SankeyChartPlot } from "../sankey-chart/SankeyChartPlot.js";

describe("chart keyboard reachability", () => {
  it("reaches a region that no other region is nearest to", async () => {
    const regions = [
      { id: "far", d: "M 0 0 H 1 V 1 Z", centerX: 0, centerY: 0 },
      { id: "a", d: "M 0 0 H 1 V 1 Z", centerX: 60, centerY: 50 },
      { id: "b", d: "M 0 0 H 1 V 1 Z", centerX: 70, centerY: 51 },
    ] as const;
    const { container, user } = setup(
      <MapChart
        values={regions.map(({ id }) => ({ id, label: id, value: 1 }))}
        regionLabel="Region"
        valueLabel="Count"
      >
        <MapChartPlot aria-label="Regions" viewBox="0 0 100 100" regions={regions}>
          {(region) => (
            <MapChartRegion key={region.region.id} region={region}>
              <path d={region.region.d} />
            </MapChartRegion>
          )}
        </MapChartPlot>
      </MapChart>,
    );
    const marks = [...container.querySelectorAll<SVGGElement>("[data-comp0='map-chart-region']")];
    act(() => marks[2]!.focus());
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(document.activeElement).toBe(marks[0]);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(marks[1]);
  });

  it("reaches every cell of a heatmap whose rows share no column", async () => {
    const { container, user } = setup(
      <HeatmapChart
        xLabel="Time"
        yLabel="Day"
        valueLabel="Count"
        values={[
          { x: "A", y: "1", value: 1 },
          { x: "B", y: "2", value: 2 },
          { x: "A", y: "3", value: 3 },
        ]}
      >
        <HeatmapChartPlot aria-label="Cells">
          {(cell) => (
            <HeatmapChartCell key={cell.index} cell={cell}>
              <rect />
            </HeatmapChartCell>
          )}
        </HeatmapChartPlot>
      </HeatmapChart>,
    );
    const cells = [...container.querySelectorAll<SVGGElement>("[data-comp0='heatmap-chart-cell']")];
    act(() => cells[0]!.focus());
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(cells[1]);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(cells[2]);
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(cells[1]);
  });

  it("keeps Left and Right in their row when Up and Down reach every row", async () => {
    const { container, user } = setup(
      <HeatmapChart
        xLabel="Time"
        yLabel="Day"
        valueLabel="Count"
        values={[
          { x: "A", y: "1", value: 1 },
          { x: "B", y: "1", value: 2 },
          { x: "A", y: "2", value: 3 },
        ]}
      >
        <HeatmapChartPlot aria-label="Cells">
          {(cell) => (
            <HeatmapChartCell key={cell.index} cell={cell}>
              <rect />
            </HeatmapChartCell>
          )}
        </HeatmapChartPlot>
      </HeatmapChart>,
    );
    const cells = [...container.querySelectorAll<SVGGElement>("[data-comp0='heatmap-chart-cell']")];
    act(() => cells[1]!.focus());
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(cells[1]);
  });

  it("reaches a sankey stage that a link also skips", async () => {
    const { container, user } = setup(
      <SankeyChart
        nodeLabel="Step"
        valueLabel="Count"
        nodes={[
          { id: "a", label: "A" },
          { id: "b", label: "B" },
          { id: "c", label: "C" },
        ]}
        links={[
          { source: "a", target: "c", value: 1 },
          { source: "a", target: "b", value: 1 },
          { source: "b", target: "c", value: 1 },
        ]}
      >
        <SankeyChartPlot aria-label="Flows">
          {({ nodes }) =>
            nodes.map((node) => (
              <SankeyChartNode key={node.value.id} node={node}>
                <rect />
              </SankeyChartNode>
            ))
          }
        </SankeyChartPlot>
      </SankeyChart>,
    );
    const nodes = [...container.querySelectorAll<SVGGElement>("[data-comp0='sankey-chart-node']")];
    act(() => nodes[0]!.focus());
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(nodes[1]);
  });
});
