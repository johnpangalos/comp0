import type { Shape } from "./shape.js";

export type Area = { x: number; y: number; width: number; height: number };
export type Text = { x: number; y: number; text: string };

/** One sheet of the drawing. Its paths are in plane units; `z` is how many sheets lie below it. */
export type Plate = {
  part: number;
  z: number;
  area: Area;
  outline: string;
  look: "paper" | "ink" | "dash";
  marks: Shape;
  texts: Text[];
  /** A flat drawing shown on the sheet, scaled into place. */
  art?: { shape: Shape; x: number; y: number; scale: number } | undefined;
  /** The chosen item in a collection carries the accent check. */
  check?: { x: number; y: number } | undefined;
};

export type Guide = { x: number; y: number; from: number; to: number };

/** A numbered callout: where its leader starts on the sheet, and its label apart and together. */
export type Pin = {
  part: number;
  z: number;
  x: number;
  y: number;
  labelX: number;
  apart: number;
  together: number;
};

/** Everything the client needs to paint the drawing at any distance between its sheets. */
export type Scene = {
  view: { x: number; y: number; width: number; height: number };
  /** Distance between two neighbouring sheets when fully apart. */
  lift: number;
  /** The sheet that stays put while the others move away from it. */
  middle: number;
  plates: Plate[];
  guides: Guide[];
  pins: Pin[];
};

export const pinRadius = 17;

/** How far down a sheet sits when the drawing is `apart` (0 is together, 1 is fully apart). */
export function lifted(scene: Pick<Scene, "lift" | "middle">, z: number, apart: number) {
  return (scene.middle - z) * (scene.lift * apart + 4 * (1 - apart));
}
