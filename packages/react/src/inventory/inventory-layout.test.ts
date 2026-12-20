import { describe, expect, it, vi } from "vitest";
import {
  sanitizeInventoryLayout,
  constrainInventoryEntry,
  inventoryAnnouncement,
  inventoryKeyDelta,
  inventoryPointerDelta,
  inventoryTrackSteps,
  proposeInventoryChange,
  resolveInventoryLayout,
  stepInventoryEntry,
  type InventoryLayout,
} from "./inventory-layout.js";

const layout: InventoryLayout = [
  { value: "a", column: 1, row: 1, columnSpan: 2, rowSpan: 1 },
  { value: "b", column: 3, row: 1, columnSpan: 2, rowSpan: 1 },
  { value: "c", column: 1, row: 2, columnSpan: 1, rowSpan: 1 },
];

describe("inventory layout", () => {
  it("reports the earliest overlapping item even when a later item occupies the first cell", () => {
    const result = sanitizeInventoryLayout(
      [
        { ...layout[1]!, rowSpan: 2 },
        { ...layout[0]!, rowSpan: 2 },
        { ...layout[2]!, columnSpan: 4 },
      ],
      4,
      2,
    );
    expect(result.problems.map((problem) => problem.key)).toEqual(["Inventory:overlap:b:c"]);
  });

  it("steps moves by origin and resizes by span", () => {
    const entry = layout[0]!;
    expect(stepInventoryEntry(entry, "move", 1, 2)).toMatchObject({ column: 2, row: 3 });
    expect(stepInventoryEntry(entry, "resize", 1, 2)).toMatchObject({ columnSpan: 3, rowSpan: 3 });
  });

  it("clamps moves to the grid and resizes to the remaining tracks", () => {
    const entry = layout[0]!;
    expect(constrainInventoryEntry({ ...entry, column: 9, row: -4 }, "move", 4, 3)).toMatchObject({
      column: 3,
      row: 1,
    });
    expect(
      constrainInventoryEntry({ ...entry, columnSpan: 9, rowSpan: 0 }, "resize", 4, 3),
    ).toMatchObject({ columnSpan: 4, rowSpan: 1 });
  });

  it("pushes obstructing items to the first free cell", () => {
    const resolved = resolveInventoryLayout(
      layout,
      "c",
      { ...layout[2]!, column: 3, row: 1 },
      4,
      3,
    );
    expect(resolved?.find((entry) => entry.value === "b")).toMatchObject({ column: 1, row: 2 });
  });

  it("rejects a proposal that does not fit", () => {
    expect(resolveInventoryLayout(layout, "a", { ...layout[0]!, column: 4 }, 4, 3)).toBeUndefined();
  });

  it("classifies a proposed change", () => {
    const base = { layout, value: "c", interaction: "move", columns: 4, rows: 2 } as const;
    expect(proposeInventoryChange({ ...base, change: (entry) => entry })?.status).toBe("unchanged");
    const moved = proposeInventoryChange({ ...base, change: (e) => ({ ...e, column: 2 }) });
    expect(moved?.status).toBe("changed");
    expect(moved?.layout?.find((entry) => entry.value === "c")?.column).toBe(2);
    const veto = vi.fn(() => false);
    const rejected = proposeInventoryChange({
      ...base,
      canChange: veto,
      change: (e) => ({ ...e, column: 2 }),
    });
    expect(rejected?.status).toBe("invalid");
    expect(veto).toHaveBeenCalledWith(expect.any(Array), "c");
    expect(proposeInventoryChange({ ...base, value: "x", change: (e) => e })).toBeUndefined();
  });

  it("reports invalid when displaced items cannot fit anywhere", () => {
    const full: InventoryLayout = [
      { value: "a", column: 1, row: 1, columnSpan: 1, rowSpan: 1 },
      { value: "b", column: 2, row: 1, columnSpan: 1, rowSpan: 1 },
    ];
    const update = proposeInventoryChange({
      layout: full,
      value: "a",
      interaction: "resize",
      columns: 2,
      rows: 1,
      change: (entry) => ({ ...entry, columnSpan: 2 }),
    });
    expect(update?.status).toBe("invalid");
  });

  it("maps arrow keys to grid deltas", () => {
    expect(inventoryKeyDelta("ArrowLeft")).toEqual({ column: -1, row: 0 });
    expect(inventoryKeyDelta("ArrowDown")).toEqual({ column: 0, row: 1 });
    expect(inventoryKeyDelta("Enter")).toBeUndefined();
  });

  it("derives grid steps from measured tracks", () => {
    const steps = inventoryTrackSteps({ width: 600, height: 400, columnGap: 8, rowGap: 0 }, 6, 4);
    expect(steps?.columnStep).toBeCloseTo((600 - 40) / 6 + 8);
    expect(steps?.rowStep).toBe(100);
    expect(
      inventoryTrackSteps({ width: 0, height: 400, columnGap: 0, rowGap: 0 }, 6, 4),
    ).toBeUndefined();
  });

  it("rounds pointer displacement to whole grid steps", () => {
    const steps = { columnStep: 100, rowStep: 50 };
    expect(inventoryPointerDelta({ x: 149, y: -80 }, steps)).toEqual({ column: 1, row: -2 });
    expect(inventoryPointerDelta({ x: 40, y: 10 }, steps)).toEqual({ column: 0, row: 0 });
  });

  it("words announcements per interaction", () => {
    const entry = layout[0]!;
    expect(inventoryAnnouncement("result", "move", "Card", entry)).toBe(
      "Card moved to column 1, row 1.",
    );
    expect(inventoryAnnouncement("result", "resize", "Card", entry)).toBe(
      "Card resized to 2 columns by 1 rows.",
    );
    expect(inventoryAnnouncement("invalid", "move", "Card")).toBe("Card cannot fit there.");
    expect(inventoryAnnouncement("cancel", "move", "Card")).toBe("Card change cancelled.");
    expect(inventoryAnnouncement("start", "resize", "Card")).toContain("Resizing Card.");
  });

  it("sanitizes duplicate, overlapping, and out-of-bounds entries without throwing", () => {
    const clean = sanitizeInventoryLayout(layout, 4, 2);
    expect(clean.layout).toEqual(layout);
    expect(clean.problems).toEqual([]);

    const duplicate = sanitizeInventoryLayout([layout[0]!, layout[0]!], 4, 2);
    expect(duplicate.layout).toEqual([layout[0]]);
    expect(duplicate.problems[0]?.message).toMatch(/more than once/);

    const overlapping = sanitizeInventoryLayout([layout[0]!, { ...layout[1]!, column: 2 }], 4, 2);
    expect(overlapping.layout).toEqual([layout[0]]);
    expect(overlapping.problems[0]?.message).toMatch(/overlap/);

    const small = sanitizeInventoryLayout(layout, 3, 2);
    expect(small.layout.length).toBeLessThan(layout.length);
    expect(small.problems[0]?.message).toMatch(/exceeds/);

    const invalidSize = sanitizeInventoryLayout([], 0, 2);
    expect(invalidSize.columns).toBe(1);
    expect(invalidSize.problems[0]?.message).toMatch(/positive integer/);

    const fractional = sanitizeInventoryLayout([{ ...layout[0]!, columnSpan: 1.5 }], 4, 2);
    expect(fractional.layout).toEqual([]);
    expect(fractional.problems[0]?.message).toMatch(/columnSpan/);
  });
});

it("preserves collision order across indexed cells and large rectangles", () => {
  const wide = { ...layout[0]!, columnSpan: 65 };
  const cell = { ...layout[1]!, column: 66, columnSpan: 1 };
  const across = { ...layout[2]!, column: 65, row: 1, columnSpan: 2 };
  for (const [first, second] of [
    [wide, cell],
    [cell, wide],
  ] as const) {
    const result = sanitizeInventoryLayout([first, second, across], 66, 1);
    expect(result.problems.map((problem) => problem.key)).toEqual([
      `Inventory:overlap:${first.value}:c`,
    ]);
  }
});

it("skips a blocker only as far as the first legal placement", () => {
  const block = { value: "block", row: 1, column: 1, rowSpan: 1, columnSpan: 1 };
  const card = { value: "card", row: 2, column: 3, rowSpan: 2, columnSpan: 2 };
  const push = (column: number, columnSpan: number, rows = 8) =>
    resolveInventoryLayout(
      [block, card],
      "block",
      { ...block, column, columnSpan, rowSpan: 5 },
      6,
      rows,
    )?.[1];
  expect(push(1, 3)).toEqual({ ...card, column: 4 });
  expect(push(3, 4)).toEqual({ ...card, row: 3, column: 1 });
  expect(push(2, 4)).toEqual({ ...card, row: 6, column: 1 });
  expect(push(2, 4, 6)).toBeUndefined();
});

it("jumps past a full-width obstruction even on a sparse grid", () => {
  const banner = { value: "banner", column: 1, row: 1, columnSpan: 1000, rowSpan: 1 };
  const card = { value: "card", column: 2, row: 2, columnSpan: 1, rowSpan: 1 };
  const result = resolveInventoryLayout(
    [banner, card],
    "banner",
    { ...banner, rowSpan: 10000 },
    1000,
    10001,
  );
  expect(result?.[1]).toEqual({ ...card, row: 10001, column: 1 });
});

it("places a dense run of displaced cards in row order and preserves input order", () => {
  const banner = { value: "banner", column: 1, row: 1, columnSpan: 10, rowSpan: 1 };
  const cards = Array.from({ length: 60 }, (_, i) => ({
    value: String(i),
    column: (i % 5) * 2 + 1,
    row: 2 + Math.floor(i / 5),
    columnSpan: 2,
    rowSpan: 1,
  })).reverse();
  const expanded = { ...banner, rowSpan: 13 };
  const push = (rows: number) =>
    resolveInventoryLayout([banner, ...cards], banner.value, expanded, 10, rows);
  expect(push(25)).toEqual([expanded, ...cards.map((card) => ({ ...card, row: card.row + 12 }))]);
  expect(push(24)).toBeUndefined();
});

it("keeps earlier gaps available for smaller cards after a wide card wraps", () => {
  const banner = { value: "banner", column: 2, row: 1, columnSpan: 3, rowSpan: 1 };
  const wide = { ...banner, value: "wide", row: 2, columnSpan: 2 };
  const small = { ...wide, value: "small", column: 4, columnSpan: 1 };
  const expanded = { ...banner, rowSpan: 3 };
  expect(resolveInventoryLayout([banner, wide, small], "banner", expanded, 4, 4)).toEqual([
    expanded,
    { ...wide, column: 1, row: 4 },
    { ...small, column: 1, row: 3 },
  ]);
});
