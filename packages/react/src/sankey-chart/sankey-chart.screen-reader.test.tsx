import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { ChartDescription, ChartTable, ChartTitle, ChartTooltip } from "../chart/index.js";
import { SankeyChart, SankeyChartLink, SankeyChartNode, SankeyChartPlot } from "./index.js";

async function start() {
  const view = setup(
    <SankeyChart
      nodes={[
        { id: "visit", label: "Site visit" },
        { id: "browse", label: "Browse products" },
        { id: "search", label: "Use search" },
        { id: "cart", label: "Add to cart" },
      ]}
      links={[
        { source: "visit", target: "browse", value: 62 },
        { source: "visit", target: "search", value: 38 },
        { source: "browse", target: "cart", value: 31 },
      ]}
      nodeLabel="Journey step"
      valueLabel="People"
      formatValue={(value) => `${value}k`}
    >
      <ChartTitle>Customer journey</ChartTitle>
      <SankeyChartPlot aria-label="Sankey chart showing customer movement">
        {({ links, nodes }) => (
          <>
            {links.map((link) => (
              <SankeyChartLink key={link.index} link={link}>
                <path d={link.path} strokeWidth={link.width} />
              </SankeyChartLink>
            ))}
            {nodes.map((node) => (
              <SankeyChartNode key={node.value.id} node={node}>
                <rect x={node.x} y={node.y} width={node.width} height={node.height} />
              </SankeyChartNode>
            ))}
            <g aria-hidden="true">
              {nodes.map((node) => (
                <text key={node.value.id} x={node.x} y={node.y}>
                  {node.value.label}
                </text>
              ))}
            </g>
          </>
        )}
      </SankeyChartPlot>
      <ChartDescription>Most visitors browse products.</ChartDescription>
      <ChartTable />
      <ChartTooltip />
    </SankeyChart>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

/** Reads the whole figure in order, as browsing with the arrow keys does. */
async function readAll() {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < 150; step++) {
    await act(() => virtual.next());
    if ((await virtual.lastSpokenPhrase()).startsWith("end of figure")) break;
  }
  return virtual.spokenPhraseLog();
}

describe("sankey chart for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says each step with its flows as arrow keys follow the connections", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(
      "image, Journey step: Site visit, Incoming People: 0k across 0 connections, Outgoing People: 100k across 2 connections",
    );
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "image, Journey step: Browse products, Incoming People: 62k across 1 connection, Outgoing People: 31k across 1 connection",
    );
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "image, Journey step: Use search, Incoming People: 38k across 1 connection, Outgoing People: 0k across 0 connections",
    );
    await user.keyboard("{ArrowLeft}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "image, Journey step: Site visit, Incoming People: 0k across 0 connections, Outgoing People: 100k across 2 connections",
    );
    await user.keyboard("{End}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "image, Journey step: Add to cart, Incoming People: 31k across 1 connection, Outgoing People: 0k across 0 connections",
    );
  });

  it("reads the steps and lists every connection in the data table", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toEqual(
      expect.arrayContaining([
        "group, Sankey chart showing customer movement",
        "image, Journey step: Site visit, Incoming People: 0k across 0 connections, Outgoing People: 100k across 2 connections",
        "image, Journey step: Add to cart, Incoming People: 31k across 1 connection, Outgoing People: 0k across 0 connections",
        "table, Customer journey",
        "columnheader, From",
        "columnheader, To",
        "columnheader, People",
        "row, Site visit Browse products 62k",
        "row, Browse products Add to cart 31k",
      ]),
    );
    // The drawn links and labels add nothing to the steps and the table.
    expect(spoken).not.toContain("Site visit");
    expect(spoken.join("\n")).not.toContain("tooltip");
  });
});
