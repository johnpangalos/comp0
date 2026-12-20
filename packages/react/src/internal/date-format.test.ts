import { expect, it } from "vitest";
import { dateFormat } from "./date-format.js";

it("shares equivalent label formats and separates locales and weekday widths", () => {
  const short = dateFormat("en-US", { weekday: "narrow", timeZone: "UTC" });
  expect(dateFormat("en-US", { weekday: "narrow", timeZone: "UTC" })).toBe(short);
  const day = Date.UTC(2026, 0, 1);
  expect(short.format(day)).toBe("T");
  expect(dateFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(day)).toBe("Thursday");
  expect(dateFormat("fr-FR", { weekday: "long", timeZone: "UTC" }).format(day)).toBe("jeudi");
});
