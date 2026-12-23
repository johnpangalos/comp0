import { describe, expect, it } from "vitest";
import { componentBySlug, components } from "../../content/catalog.js";
import { itemShape } from "./diagram.js";
import { lifted } from "./scene.js";
import { takeApart } from "./take-apart.js";

function draw(slug: string) {
  const doc = componentBySlug.get(slug);
  if (!doc) throw new Error(`${slug} documentation is missing.`);
  const scene = takeApart(slug, doc.parts);
  if (!scene) throw new Error(`${slug} has no take-apart drawing.`);
  const part = (name: string) => {
    const number = doc.parts.findIndex((candidate) => candidate.name === name) + 1;
    const pin = scene.pins.find((candidate) => candidate.part === number);
    if (!pin) throw new Error(`${slug} has no pin for ${name}.`);
    return pin;
  };
  return { scene, part };
}

describe("takeApart", () => {
  it("numbers every part of every component made of several parts, inside the picture", () => {
    for (const { slug, parts } of components) {
      const scene = takeApart(slug, parts);
      if (parts.length < 2) {
        expect(scene, slug).toBeUndefined();
        continue;
      }
      expect(
        scene?.pins.map((pin) => pin.part),
        slug,
      ).toEqual(parts.map((_, index) => index + 1));
      const { view, pins, plates } = scene!;
      for (const number of parts.keys())
        expect(
          plates.some((plate) => plate.part === number + 1),
          `${slug} part ${number + 1}`,
        ).toBe(true);
      for (const pin of pins) {
        for (const y of [pin.apart, pin.together]) {
          expect(Number.isFinite(y), slug).toBe(true);
          expect(y, slug).toBeGreaterThan(view.y);
          expect(y, slug).toBeLessThan(view.y + view.height);
        }
      }
    }
  });

  it("keeps callout numbers from covering each other", () => {
    for (const { slug, parts } of components) {
      const pins = takeApart(slug, parts)?.pins ?? [];
      for (const pin of pins)
        for (const other of pins) {
          if (other.part <= pin.part || other.labelX !== pin.labelX) continue;
          expect(Math.abs(other.apart - pin.apart), slug).toBeGreaterThanOrEqual(34);
          expect(Math.abs(other.together - pin.together), slug).toBeGreaterThanOrEqual(34);
        }
    }
  });

  it("gives every sheet and guide in one layer its own outline or place", () => {
    for (const { slug, parts } of components) {
      const scene = takeApart(slug, parts);
      const sheets = scene?.plates.map(({ z, outline }) => `${z} ${outline}`) ?? [];
      const guides = scene?.guides.map(({ to, x, y }) => `${to} ${x} ${y}`) ?? [];
      expect(new Set(sheets).size, slug).toBe(sheets.length);
      expect(new Set(guides).size, slug).toBe(guides.length);
    }
  });

  it("lifts nested parts above the part that holds them", () => {
    const list = draw("grid-list");
    expect(list.part("GridListDragHandle").z).toBeGreaterThan(list.part("GridListItem").z);
    expect(list.part("GridListMoveButton").z).toBeGreaterThan(list.part("GridListItem").z);
    const select = draw("select");
    expect(select.part("SelectPopover").z).toBeGreaterThan(select.part("Select").z);
    expect(select.part("SelectOption").z).toBeGreaterThan(select.part("SelectPopover").z);
  });

  it("moves sheets further from each other as the drawing comes apart", () => {
    const { scene } = draw("select");
    const gap = (apart: number) => lifted(scene, 0, apart) - lifted(scene, 1, apart);
    expect(gap(0)).toBeGreaterThan(0);
    expect(gap(1)).toBeGreaterThan(gap(0));
  });

  it("draws Comparison options and values like table columns and cells", () => {
    expect(itemShape("ComparisonOption")).toBe(itemShape("TableColumn"));
    expect(itemShape("ComparisonValue")).toBe(itemShape("TableCell"));
    expect(itemShape("SelectOption")).toBe("row");
  });

  it("gives every chart its own graphic", () => {
    const charts = components.filter((component) => component.group === "charts");
    const graphics = charts.map(({ slug, parts }) => {
      const plates = takeApart(slug, parts)?.plates ?? [];
      const graphic = plates.find((plate) => plate.art);
      expect(graphic, slug).toBeDefined();
      return JSON.stringify(graphic?.art?.shape);
    });
    expect(new Set(graphics).size).toBe(charts.length);
  });
});
