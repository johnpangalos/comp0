import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { VisuallyHidden } from "../visually-hidden/index.js";
import {
  Comparison,
  ComparisonBody,
  ComparisonFeature,
  ComparisonHeader,
  ComparisonOption,
  ComparisonRow,
  ComparisonValue,
} from "./index.js";

async function read() {
  const view = setup(
    <Comparison aria-label="Plans compared">
      <ComparisonHeader>
        <tr>
          <th scope="col">
            <VisuallyHidden>Feature</VisuallyHidden>
          </th>
          <ComparisonOption value="free">Free</ComparisonOption>
          <ComparisonOption value="team" recommended>
            Team
          </ComparisonOption>
        </tr>
      </ComparisonHeader>
      <ComparisonBody>
        <ComparisonRow>
          <ComparisonFeature>Projects</ComparisonFeature>
          <ComparisonValue option="free">3</ComparisonValue>
          <ComparisonValue option="team">50</ComparisonValue>
        </ComparisonRow>
        <ComparisonRow>
          <ComparisonFeature>Priority support</ComparisonFeature>
          <ComparisonValue option="free" included={false}>
            <svg>
              <title>minus</title>
            </svg>
          </ComparisonValue>
          <ComparisonValue option="team" included>
            <svg>
              <title>check</title>
            </svg>
          </ComparisonValue>
        </ComparisonRow>
      </ComparisonBody>
    </Comparison>,
  );
  await act(() => virtual.start({ container: view.container }));
  for (let step = 0; step < 30; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("comparison for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the table, the options with their recommendation and each row's feature", async () => {
    const spoken = await read();
    expect(spoken).toContain("table, Plans compared");
    expect(spoken).toContain("columnheader, Free");
    expect(spoken).toContain("columnheader, Team , Recommended");
    expect(spoken).toContain("rowheader, Projects");
    expect(spoken).toContain("cell, 50");
    expect(spoken).toContain("rowheader, Priority support");
  });

  it("says yes and no in words and leaves the marks unread", async () => {
    const spoken = await read();
    expect(spoken).toContain("cell, Not included");
    expect(spoken).toContain("cell, Included");
    expect(spoken.join()).not.toMatch(/minus|check/);
  });
});
