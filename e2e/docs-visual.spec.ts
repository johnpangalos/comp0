import { expect, test, type Page } from "@playwright/test";
import axe from "axe-core";
import { componentSlugs, visitExample } from "./wcag.js";

// What the docs' own styling decides and the other sweeps leave out: 1.4.11 for the edges of
// form controls and for focus rings in the live examples and the docs shell, in light and dark
// mode, and axe's WCAG rules on the pages outside /components/<slug>. Runs in Chromium only.

const slugs = componentSlugs.filter(
  (slug) => !process.env.VISUAL_SLUGS || process.env.VISUAL_SLUGS.split(" ").includes(slug),
);

/** Color math and names, installed before each page's own scripts. */
function helpers() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  type Color = [number, number, number, number];
  const parse = (color: string): Color => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
    return [red!, green!, blue!, alpha! / 255];
  };
  const over = (top: Color, below: Color): Color => {
    const mix = (index: 0 | 1 | 2) => top[index] * top[3] + below[index] * (1 - top[3]);
    return [mix(0), mix(1), mix(2), 1];
  };
  const luminance = (color: Color) => {
    const [red, green, blue] = color.slice(0, 3).map((value) => {
      const share = value / 255;
      return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
  };
  /** What is painted behind an element's box, or undefined over an image. */
  const behind = (element: Element | null) => {
    const layers: Color[] = [];
    for (let node = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage !== "none") return undefined;
      const color = parse(style.backgroundColor);
      if (color[3] > 0) layers.push(color);
      if (color[3] === 1) break;
    }
    const dark = matchMedia("(prefers-color-scheme: dark)").matches;
    const canvasColor: Color = dark ? [18, 18, 18, 1] : [255, 255, 255, 1];
    return layers.reverse().reduce((below, layer) => over(layer, below), canvasColor);
  };
  /** The contrast of `color` with what is behind `element`; images count as enough. */
  const contrast = (color: string, element: Element | null) => {
    const below = behind(element);
    if (!below) return 21;
    const [light, dark] = [luminance(over(parse(color), below)), luminance(below)].sort(
      (one, two) => two - one,
    );
    return (light! + 0.05) / (dark! + 0.05);
  };
  const name = (element: Element) => {
    const label =
      element.getAttribute("aria-label") ||
      (element as HTMLInputElement).labels?.[0]?.textContent ||
      element.textContent ||
      "";
    const text = element.localName === "pre" ? "code" : label.replace(/\s+/g, " ").trim();
    return `${element.getAttribute("role") ?? element.localName} "${text.slice(0, 40)}"`;
  };
  /** The strongest contrast among the borders, outline, shadow rings and fill of `element`. */
  const edge = (element: Element, { ringsOnly = false } = {}) => {
    const style = getComputedStyle(element);
    // A wrapper of the same size, like a filled calendar cell, is not what surrounds the box.
    const { width, height } = element.getBoundingClientRect();
    let outside = element.parentElement;
    while (outside?.parentElement) {
      const around = outside.getBoundingClientRect();
      if (around.width > width + 1 || around.height > height + 1) break;
      outside = outside.parentElement;
    }
    const found: number[] = [];
    if (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) {
      const inset = parseFloat(style.outlineOffset) < 0;
      found.push(contrast(style.outlineColor, inset ? element : outside));
    }
    for (const color of style.boxShadow.match(/(?:rgba?|oklch|oklab|color|lab|lch)\([^)]*\)/g) ??
      [])
      found.push(contrast(color, outside));
    if (ringsOnly) return Math.max(0, ...found);
    for (const side of ["top", "right", "bottom", "left"]) {
      if (parseFloat(style.getPropertyValue(`border-${side}-width`)) > 0)
        found.push(contrast(style.getPropertyValue(`border-${side}-color`), outside));
    }
    found.push(contrast(style.backgroundColor, outside));
    return Math.max(0, ...found);
  };
  Object.assign(window, { docsVisual: { edge, name } });
}

type Visual = {
  edge: (element: Element, options?: { ringsOnly?: boolean }) => number;
  name: (element: Element) => string;
};

async function settle(page: Page) {
  await page.addStyleTag({ content: "* { transition: none !important }" });
}

/** Form controls whose box is the only sign of where to click or type. */
function faintControls(root: Element) {
  const { edge, name } = (window as unknown as { docsVisual: Visual }).docsVisual;
  const selector =
    "input:not([type=hidden], [type=range], [type=file]), textarea, select, [role=checkbox], [role=radio], [role=switch], [role=spinbutton]";
  return [...root.querySelectorAll(selector)].flatMap((control) => {
    const box = control.getBoundingClientRect();
    const off = control.matches(":disabled") || control.closest("[data-disabled], [inert]");
    if (!control.checkVisibility() || off || box.width < 6 || box.height < 6) return [];
    // The edge can be the control's own, or belong to a box drawn around or beside it.
    const parent = control.parentElement!;
    const boxes = [
      control,
      parent,
      parent.parentElement!,
      ...parent.querySelectorAll("span, div, svg"),
    ];
    const best = Math.max(...boxes.slice(0, 14).map((one) => edge(one)));
    return best < 3 ? [`${name(control)}: edge ${best.toFixed(2)}:1, needs 3:1`] : [];
  });
}

/** Tabs through the page, or `within` it, and returns the stops whose focus ring is too faint. */
async function faintRings(page: Page, within: string, limit: number) {
  await page.evaluate((selector) => {
    const start = document.createElement("span");
    start.tabIndex = -1;
    document.querySelector(selector)!.prepend(start);
    start.focus();
    start.addEventListener("blur", () => start.remove());
  }, within);
  const seen: string[] = [];
  for (let stop = 0; stop < limit; stop++) {
    await page.keyboard.press("Tab");
    const found = await page.evaluate((selector) => {
      const { edge, name } = (window as unknown as { docsVisual: Visual }).docsVisual;
      const focused = document.activeElement;
      if (!focused || focused === document.body || !focused.closest(selector)) return null;
      const { opacity, outlineStyle } = getComputedStyle(focused);
      const box = focused.getBoundingClientRect();
      // Something beside a native input nobody sees (a swatch, a label) carries its ring.
      const unseen = opacity === "0" || box.width < 3 || box.height < 3;
      const parent = focused.parentElement!;
      const near = unseen ? [parent, parent.parentElement!, ...parent.children] : [focused];
      const best = Math.max(...near.map((one) => edge(one, { ringsOnly: true })));
      return { best, name: name(focused), own: !unseen && outlineStyle !== "none" };
    }, within);
    if (!found) break;
    if (found.own && found.best < 3)
      seen.push(`${found.name}: focus ring ${found.best.toFixed(2)}:1, needs 3:1`);
  }
  return [...new Set(seen)];
}

test.beforeEach(async ({ browserName, page }) => {
  test.skip(browserName !== "chromium", "colors are computed the same way in every engine");
  await page.addInitScript(helpers);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

for (const slug of slugs) {
  test(`${slug}: controls and focus rings stand out`, async ({ page }) => {
    await visitExample(page, slug);
    await settle(page);
    const findings: Record<string, string[]> = {};
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      const controls = await page
        .locator(".docs-example")
        .evaluateAll(
          (examples, source) => examples.flatMap(new Function(`return ${source}`)()),
          faintControls.toString(),
        );
      findings[colorScheme] = [
        ...controls,
        ...(await faintRings(page, ".docs-example", 25)),
      ] as string[];
    }
    expect(findings).toEqual({ light: [], dark: [] });
  });
}

const pages = [
  "/",
  "/components",
  "/components/tabs",
  ...["catalog", "examples", "format", "payloads", "prompt", "renderer", "safety", "server"].map(
    (page) => `/genui/${page}`,
  ),
  "/genui/styling",
  "/genui/utilities",
];

for (const path of pages) {
  test(`${path}: the docs page meets the WCAG rules and its focus rings stand out`, async ({
    page,
  }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    await settle(page);
    await page.addScriptTag({ content: axe.source });
    const findings: Record<string, string[]> = {};
    const wcagRules = () =>
      page.evaluate(async () => {
        const engine = (window as unknown as { axe: typeof axe }).axe;
        const values = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
        const result = await engine.run(document, {
          runOnly: { type: "tag", values },
          // Experimental in axe, but 2.5.3 is level A.
          rules: { "label-content-name-mismatch": { enabled: true } },
        });
        return result.violations.flatMap(({ id, nodes }) =>
          nodes.map(({ target }) => `${id}: ${target.join(" ")}`),
        );
      });
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      findings[colorScheme] = [...(await wcagRules()), ...(await faintRings(page, "body", 40))];
    }
    await page.emulateMedia({ colorScheme: "light" });
    const code = page.locator("main pre[tabindex]").first();
    if ((await code.count()) > 0) {
      await code.focus();
      const ratio = await code.evaluate((element) =>
        (window as unknown as { docsVisual: Visual }).docsVisual.edge(element, { ringsOnly: true }),
      );
      if (ratio < 3) findings.light!.push(`code: focus ring ${ratio.toFixed(2)}:1, needs 3:1`);
    }
    // Tables and code only scroll sideways, and need a way in for the keyboard, on a small screen.
    await page.setViewportSize({ width: 320, height: 844 });
    findings.narrow = await wcagRules();
    expect(findings).toEqual({ light: [], dark: [], narrow: [] });
  });
}
