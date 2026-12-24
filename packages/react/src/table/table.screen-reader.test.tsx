import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableColumn,
  TableFooter,
  TableHeader,
  TableRow,
  TableRowHeader,
} from "./index.js";

const people = [
  ["ada", "Ada Lovelace", "London"],
  ["grace", "Grace Hopper", "New York"],
] as const;

function Directory() {
  const [ascending, setAscending] = useState(true);
  const [selected, setSelected] = useState<string[]>(["ada"]);
  return (
    <Table aria-multiselectable="true" onRangeSelect={setSelected}>
      <TableCaption>People directory</TableCaption>
      <TableHeader>
        <TableRow>
          <TableColumn
            sort={ascending ? "ascending" : "descending"}
            onSort={() => setAscending(!ascending)}
          >
            Name
          </TableColumn>
          <TableColumn>City</TableColumn>
        </TableRow>
      </TableHeader>
      <TableBody>
        {people.map(([id, name, city]) => (
          <TableRow key={id} value={id} selected={selected.includes(id)}>
            <TableRowHeader>{name}</TableRowHeader>
            <TableCell>{city}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={2}>{selected.length} of 2 selected</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}

async function start() {
  const view = setup(<Directory />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read(steps: number) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("table for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the named grid, its headers, sort order, cells and selected rows", async () => {
    await start();
    const spoken = await read(40);
    expect(spoken).toContain("grid, People directory, multi-selectable");
    expect(spoken).toContain("columnheader, Name, sorted in ascending order");
    expect(spoken).toContain("columnheader, City");
    expect(spoken).toContain("row, Ada Lovelace London, selected");
    expect(spoken).toContain("row, Grace Hopper New York, not selected");
    expect(spoken).toContain("rowheader, Ada Lovelace");
    expect(spoken).toContain("gridcell, New York");
    expect(spoken).toContain("gridcell, 1 of 2 selected, column span 2");
  });

  it("says each cell as the arrow keys move", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("columnheader, Name, sorted in ascending order");
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe("rowheader, Ada Lovelace");
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("gridcell, London");
  });

  it("says the new sort order and the newly selected rows", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await read(30)).toContain("columnheader, Name, sorted in descending order");
    await user.keyboard("{ArrowDown}{Shift>}{ArrowDown}{/Shift}");
    expect(await virtual.lastSpokenPhrase()).toBe("rowheader, Grace Hopper");
    expect(await read(30)).toContain("row, Grace Hopper New York, selected");
  });
});
