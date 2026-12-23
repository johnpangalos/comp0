import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { DescriptionGroup, DescriptionList, DescriptionTerm, DescriptionValue } from "./index.js";

afterEach(async () => {
  await act(() => virtual.stop());
});

describe("description list for a screen reader", () => {
  it("reads each term before all of its values, in document order", async () => {
    const view = setup(
      <DescriptionList>
        <DescriptionGroup>
          <DescriptionTerm>Departure</DescriptionTerm>
          <DescriptionValue>18 June 2027</DescriptionValue>
          <DescriptionValue>Pier 2</DescriptionValue>
        </DescriptionGroup>
        <DescriptionGroup>
          <DescriptionTerm>Reference</DescriptionTerm>
          <DescriptionValue>HL-64821</DescriptionValue>
        </DescriptionGroup>
      </DescriptionList>,
    );
    await act(() => virtual.start({ container: view.container }));
    for (let step = 0; step < 14; step++) await act(() => virtual.next());
    expect((await virtual.spokenPhraseLog()).slice(0, 15)).toEqual([
      "term",
      "Departure",
      "end of term",
      "definition",
      "18 June 2027",
      "end of definition",
      "definition",
      "Pier 2",
      "end of definition",
      "term",
      "Reference",
      "end of term",
      "definition",
      "HL-64821",
      "end of definition",
    ]);
  });
});
