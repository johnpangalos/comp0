// The look of the live examples: round 1.
export default {
  "faint-grip-icons": {
    "the reorder grip of a file shows": {
      criterion: "1.4.11",
      path: "/components/grid-list",
      reference:
        '<style>body{font:16px sans-serif;margin:24px;background:#fff;color:#000}@media (prefers-color-scheme: dark){body{background:#000;color:#fff}}button{background:none;border:0;color:#666;padding:4px}@media (prefers-color-scheme: dark){button{color:#aaa}}</style><button aria-label="Reorder report.pdf"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="2"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="12" r="2"/></svg></button>',
      test: async ({ page, root, need }) => {
        const area = (await page.locator(".docs-example").count())
          ? page.locator(".docs-example")
          : root;
        const button = area
          .getByRole("button", { name: "Reorder report.pdf", exact: true })
          .first();
        await button.waitFor({ state: "attached" });
        const ratio = await button.evaluate((element) => {
          const context = document
            .createElement("canvas")
            .getContext("2d", { willReadFrequently: true });
          const parse = (color) => {
            context.clearRect(0, 0, 1, 1);
            context.fillStyle = color;
            context.fillRect(0, 0, 1, 1);
            const d = context.getImageData(0, 0, 1, 1).data;
            return [d[0], d[1], d[2], d[3] / 255];
          };
          const over = (top, under) =>
            [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3]));
          const light = (color) => {
            const [r, g, b] = color.map((v) =>
              v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
            );
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const layers = [];
          const from = element.tagName.toLowerCase() === "svg" ? element.parentElement : element;
          for (let node = from; node; node = node.parentElement) {
            const c = parse(getComputedStyle(node).backgroundColor);
            layers.push(c);
            if (c[3] === 1) break;
          }
          const behind = layers
            .reverse()
            .reduce(
              (under, c) => over(c, under),
              matchMedia("(prefers-color-scheme: dark)").matches ? [18, 18, 18] : [255, 255, 255],
            );
          const shapes = [
            ...element.querySelectorAll("path, circle, rect, line, polyline, polygon, ellipse"),
          ];
          let best = 1;
          for (const shape of shapes.length ? shapes : [element]) {
            const style = getComputedStyle(shape);
            let alpha = 1;
            for (let node = shape; node; node = node.parentElement)
              alpha *= Number(getComputedStyle(node).opacity);
            let paints = [style.color];
            if (shapes.length)
              paints = [
                style.fill !== "none" ? style.fill : "",
                style.stroke !== "none" && parseFloat(style.strokeWidth) > 0 ? style.stroke : "",
              ].filter(Boolean);
            for (const paint of paints) {
              const c = parse(paint);
              const [high, low] = [
                light(over([c[0], c[1], c[2], c[3] * alpha], behind)),
                light(behind),
              ].sort((a, b) => b - a);
              best = Math.max(best, (high + 0.05) / (low + 0.05));
            }
          }
          return best;
        });
        need(
          ratio >= 3,
          "the icon of Reorder report.pdf is " + ratio.toFixed(2) + ":1 against what is behind it",
        );
      },
    },
    "the move grip of an inventory card shows": {
      criterion: "1.4.11",
      path: "/components/inventory",
      reference:
        '<style>body{font:16px sans-serif;margin:24px;background:#fff;color:#000}@media (prefers-color-scheme: dark){body{background:#000;color:#fff}}button{background:none;border:0;color:#666;padding:4px}@media (prefers-color-scheme: dark){button{color:#aaa}}</style><button aria-label="Move Revenue"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="2"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="12" r="2"/></svg></button>',
      test: async ({ page, root, need }) => {
        const area = (await page.locator(".docs-example").count())
          ? page.locator(".docs-example")
          : root;
        const button = area.getByRole("button", { name: "Move Revenue", exact: true }).first();
        await button.waitFor({ state: "attached" });
        const ratio = await button.evaluate((element) => {
          const context = document
            .createElement("canvas")
            .getContext("2d", { willReadFrequently: true });
          const parse = (color) => {
            context.clearRect(0, 0, 1, 1);
            context.fillStyle = color;
            context.fillRect(0, 0, 1, 1);
            const d = context.getImageData(0, 0, 1, 1).data;
            return [d[0], d[1], d[2], d[3] / 255];
          };
          const over = (top, under) =>
            [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3]));
          const light = (color) => {
            const [r, g, b] = color.map((v) =>
              v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
            );
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const layers = [];
          const from = element.tagName.toLowerCase() === "svg" ? element.parentElement : element;
          for (let node = from; node; node = node.parentElement) {
            const c = parse(getComputedStyle(node).backgroundColor);
            layers.push(c);
            if (c[3] === 1) break;
          }
          const behind = layers
            .reverse()
            .reduce(
              (under, c) => over(c, under),
              matchMedia("(prefers-color-scheme: dark)").matches ? [18, 18, 18] : [255, 255, 255],
            );
          const shapes = [
            ...element.querySelectorAll("path, circle, rect, line, polyline, polygon, ellipse"),
          ];
          let best = 1;
          for (const shape of shapes.length ? shapes : [element]) {
            const style = getComputedStyle(shape);
            let alpha = 1;
            for (let node = shape; node; node = node.parentElement)
              alpha *= Number(getComputedStyle(node).opacity);
            let paints = [style.color];
            if (shapes.length)
              paints = [
                style.fill !== "none" ? style.fill : "",
                style.stroke !== "none" && parseFloat(style.strokeWidth) > 0 ? style.stroke : "",
              ].filter(Boolean);
            for (const paint of paints) {
              const c = parse(paint);
              const [high, low] = [
                light(over([c[0], c[1], c[2], c[3] * alpha], behind)),
                light(behind),
              ].sort((a, b) => b - a);
              best = Math.max(best, (high + 0.05) / (low + 0.05));
            }
          }
          return best;
        });
        need(
          ratio >= 3,
          "the icon of Move Revenue is " + ratio.toFixed(2) + ":1 against what is behind it",
        );
      },
    },
    "the move grip of a floating panel shows": {
      criterion: "1.4.11",
      path: "/components/floating-panel",
      reference:
        '<style>body{font:16px sans-serif;margin:24px;background:#fff;color:#000}@media (prefers-color-scheme: dark){body{background:#000;color:#fff}}button{background:none;border:0;color:#666;padding:4px}@media (prefers-color-scheme: dark){button{color:#aaa}}</style><button aria-label="Move panel"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="2"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="12" r="2"/></svg></button>',
      test: async ({ page, root, need }) => {
        const area = (await page.locator(".docs-example").count())
          ? page.locator(".docs-example")
          : root;
        const button = area.getByRole("button", { name: "Move panel", exact: true }).first();
        await button.waitFor({ state: "attached" });
        const ratio = await button.evaluate((element) => {
          const context = document
            .createElement("canvas")
            .getContext("2d", { willReadFrequently: true });
          const parse = (color) => {
            context.clearRect(0, 0, 1, 1);
            context.fillStyle = color;
            context.fillRect(0, 0, 1, 1);
            const d = context.getImageData(0, 0, 1, 1).data;
            return [d[0], d[1], d[2], d[3] / 255];
          };
          const over = (top, under) =>
            [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3]));
          const light = (color) => {
            const [r, g, b] = color.map((v) =>
              v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
            );
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const layers = [];
          const from = element.tagName.toLowerCase() === "svg" ? element.parentElement : element;
          for (let node = from; node; node = node.parentElement) {
            const c = parse(getComputedStyle(node).backgroundColor);
            layers.push(c);
            if (c[3] === 1) break;
          }
          const behind = layers
            .reverse()
            .reduce(
              (under, c) => over(c, under),
              matchMedia("(prefers-color-scheme: dark)").matches ? [18, 18, 18] : [255, 255, 255],
            );
          const shapes = [
            ...element.querySelectorAll("path, circle, rect, line, polyline, polygon, ellipse"),
          ];
          let best = 1;
          for (const shape of shapes.length ? shapes : [element]) {
            const style = getComputedStyle(shape);
            let alpha = 1;
            for (let node = shape; node; node = node.parentElement)
              alpha *= Number(getComputedStyle(node).opacity);
            let paints = [style.color];
            if (shapes.length)
              paints = [
                style.fill !== "none" ? style.fill : "",
                style.stroke !== "none" && parseFloat(style.strokeWidth) > 0 ? style.stroke : "",
              ].filter(Boolean);
            for (const paint of paints) {
              const c = parse(paint);
              const [high, low] = [
                light(over([c[0], c[1], c[2], c[3] * alpha], behind)),
                light(behind),
              ].sort((a, b) => b - a);
              best = Math.max(best, (high + 0.05) / (low + 0.05));
            }
          }
          return best;
        });
        need(
          ratio >= 3,
          "the icon of Move panel is " + ratio.toFixed(2) + ":1 against what is behind it",
        );
      },
    },
  },
  "inventory-clipped-text": {
    "the alerts description stays whole with text spacing": {
      criterion: "1.4.12",
      path: "/components/inventory",
      reference:
        "<style>body{font:16px sans-serif;margin:24px;background:#fff;color:#000}@media (prefers-color-scheme: dark){body{background:#000;color:#fff}}div{width:100%;max-width:400px}</style><div><h3>Alerts</h3><p>Inventory warnings</p><p>7.4%</p></div>",
      test: async ({ page, root, need }) => {
        const area = (await page.locator(".docs-example").count())
          ? page.locator(".docs-example")
          : root;
        await page.addStyleTag({
          content:
            "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important } p { margin-bottom: 2em !important }",
        });

        await page.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
        );
        const target = area.getByText("Inventory warnings", { exact: true }).first();
        await target.waitFor({ state: "attached" });
        const wrong = await target.evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const boxes = [...range.getClientRects()];
          for (let node = element; node && node !== document.body; node = node.parentElement) {
            const style = getComputedStyle(node);
            const box = node.getBoundingClientRect();
            const cutsX = ["hidden", "clip"].includes(style.overflowX);
            const cutsY = ["hidden", "clip"].includes(style.overflowY);
            if (cutsX && boxes.some((b) => b.right > box.right + 2 || b.left < box.left - 2))
              return "cut off at the side";
            if (cutsY && boxes.some((b) => b.bottom > box.bottom + 4 || b.top < box.top - 4))
              return "cut off at the top or bottom";
            if (/auto|scroll/.test(style.overflowX + style.overflowY)) break;
          }
          return "";
        });
        need(!wrong, '"Inventory warnings" is ' + wrong);
      },
    },
    "the alerts description stays whole at 200% text": {
      criterion: "1.4.4",
      path: "/components/inventory",
      reference:
        "<style>body{font:16px sans-serif;margin:24px;background:#fff;color:#000}@media (prefers-color-scheme: dark){body{background:#000;color:#fff}}div{width:100%;max-width:400px}</style><div><h3>Alerts</h3><p>Inventory warnings</p><p>7.4%</p></div>",
      test: async ({ page, root, need }) => {
        const area = (await page.locator(".docs-example").count())
          ? page.locator(".docs-example")
          : root;

        const session = await page.context().newCDPSession(page);
        await session.send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 26 } });
        await page.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
        );
        const target = area.getByText("Inventory warnings", { exact: true }).first();
        await target.waitFor({ state: "attached" });
        const wrong = await target.evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const boxes = [...range.getClientRects()];
          for (let node = element; node && node !== document.body; node = node.parentElement) {
            const style = getComputedStyle(node);
            const box = node.getBoundingClientRect();
            const cutsX = ["hidden", "clip"].includes(style.overflowX);
            const cutsY = ["hidden", "clip"].includes(style.overflowY);
            if (cutsX && boxes.some((b) => b.right > box.right + 2 || b.left < box.left - 2))
              return "cut off at the side";
            if (cutsY && boxes.some((b) => b.bottom > box.bottom + 4 || b.top < box.top - 4))
              return "cut off at the top or bottom";
            if (/auto|scroll/.test(style.overflowX + style.overflowY)) break;
          }
          return "";
        });
        need(!wrong, '"Inventory warnings" is ' + wrong);
      },
    },
  },
  "unchecked-control-edges": {
    "an unchosen radio shows": {
      criterion: "1.4.11",
      path: "/components/radio",
      reference:
        '<style>body{font:16px sans-serif;margin:24px;background:#fff;color:#000}@media (prefers-color-scheme: dark){body{background:#000;color:#fff}}label{display:flex;gap:10px;align-items:center;padding:20px 60px}input{width:16px;height:16px;margin:0}</style><label><input type="radio"  aria-label="Express"><span>Express</span></label>',
      test: async ({ page, root, need }) => {
        const area = (await page.locator(".docs-example").count())
          ? page.locator(".docs-example")
          : root;
        const strong = async (page, one, two) =>
          page.evaluate(
            async ([first, second]) => {
              const load = async (data) => {
                const image = new Image();
                image.src = "data:image/png;base64," + data;
                await image.decode();
                const canvas = document.createElement("canvas");
                canvas.width = image.width;
                canvas.height = image.height;
                const context = canvas.getContext("2d");
                context.drawImage(image, 0, 0);
                return context.getImageData(0, 0, image.width, image.height);
              };
              const light = (d, i) => {
                const [r, g, b] = [d[i], d[i + 1], d[i + 2]].map((v) =>
                  v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
                );
                return 0.2126 * r + 0.7152 * g + 0.0722 * b;
              };
              const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
              const a = await load(first);
              const b = second ? await load(second) : null;
              let behind = 0;
              if (!b) {
                const seen = new Map();
                for (let i = 0; i < a.data.length; i += 4) {
                  const key = a.data.slice(i, i + 3).join();
                  seen.set(key, (seen.get(key) ?? 0) + 1);
                }
                const [most] = [...seen].sort((x, y) => y[1] - x[1])[0];
                behind = light(most.split(",").map(Number), 0);
              }
              let count = 0;
              for (let y = 0; y < Math.min(a.height, b?.height ?? a.height); y++)
                for (let x = 0; x < Math.min(a.width, b?.width ?? a.width); x++) {
                  const i = (y * a.width + x) * 4;
                  const other = b ? light(b.data, (y * b.width + x) * 4) : behind;
                  if (ratio(light(a.data, i), other) >= 2.95) count++;
                }
              return count;
            },
            [one.toString("base64"), two ? two.toString("base64") : ""],
          );
        const input = area.getByRole("radio", { name: "Express" }).first();
        await input.waitFor({ state: "attached" });
        await input.scrollIntoViewIfNeeded();
        if (await input.isChecked()) await input.evaluate((element) => element.click());
        need(!(await input.isChecked()), "the control did not turn off");
        await page.evaluate(() => document.activeElement?.blur());
        await page.mouse.move(0, 0);
        await input.evaluate((element) => element.scrollIntoView({ block: "center" }));
        const clip = await input.evaluate((element, role) => {
          const cell = element.closest("td");
          if (cell) {
            const box = cell.getBoundingClientRect();
            return { x: box.x + 3, y: box.y + 3, width: box.width - 6, height: box.height - 6 };
          }
          const holder = element.closest("label") ?? element.parentElement;
          const walker = document.createTreeWalker(holder, NodeFilter.SHOW_TEXT);
          let node = walker.nextNode();
          while (node && !node.textContent.trim()) node = walker.nextNode();
          const range = document.createRange();
          range.selectNodeContents(node);
          const text = range.getBoundingClientRect();
          const width = role === "switch" ? 48 : 28;
          return { x: text.x - width - 2, y: text.y + text.height / 2 - 14, width, height: 28 };
        }, "radio");
        const count = await strong(page, await page.screenshot({ clip }));
        need(
          count >= 16,
          "nothing that shows where the unchecked control is reaches 3:1 (" + count + " pixels do)",
        );
      },
    },
    "an unchecked checkbox shows": {
      criterion: "1.4.11",
      path: "/components/checkbox",
      reference:
        '<style>body{font:16px sans-serif;margin:24px;background:#fff;color:#000}@media (prefers-color-scheme: dark){body{background:#000;color:#fff}}label{display:flex;gap:10px;align-items:center;padding:20px 60px}input{width:16px;height:16px;margin:0}</style><label><input type="checkbox"  aria-label="Send me product updates"><span>Send me product updates</span></label>',
      test: async ({ page, root, need }) => {
        const area = (await page.locator(".docs-example").count())
          ? page.locator(".docs-example")
          : root;
        const strong = async (page, one, two) =>
          page.evaluate(
            async ([first, second]) => {
              const load = async (data) => {
                const image = new Image();
                image.src = "data:image/png;base64," + data;
                await image.decode();
                const canvas = document.createElement("canvas");
                canvas.width = image.width;
                canvas.height = image.height;
                const context = canvas.getContext("2d");
                context.drawImage(image, 0, 0);
                return context.getImageData(0, 0, image.width, image.height);
              };
              const light = (d, i) => {
                const [r, g, b] = [d[i], d[i + 1], d[i + 2]].map((v) =>
                  v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
                );
                return 0.2126 * r + 0.7152 * g + 0.0722 * b;
              };
              const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
              const a = await load(first);
              const b = second ? await load(second) : null;
              let behind = 0;
              if (!b) {
                const seen = new Map();
                for (let i = 0; i < a.data.length; i += 4) {
                  const key = a.data.slice(i, i + 3).join();
                  seen.set(key, (seen.get(key) ?? 0) + 1);
                }
                const [most] = [...seen].sort((x, y) => y[1] - x[1])[0];
                behind = light(most.split(",").map(Number), 0);
              }
              let count = 0;
              for (let y = 0; y < Math.min(a.height, b?.height ?? a.height); y++)
                for (let x = 0; x < Math.min(a.width, b?.width ?? a.width); x++) {
                  const i = (y * a.width + x) * 4;
                  const other = b ? light(b.data, (y * b.width + x) * 4) : behind;
                  if (ratio(light(a.data, i), other) >= 2.95) count++;
                }
              return count;
            },
            [one.toString("base64"), two ? two.toString("base64") : ""],
          );
        const input = area.getByRole("checkbox", { name: "Send me product updates" }).first();
        await input.waitFor({ state: "attached" });
        await input.scrollIntoViewIfNeeded();
        if (await input.isChecked()) await input.evaluate((element) => element.click());
        need(!(await input.isChecked()), "the control did not turn off");
        await page.evaluate(() => document.activeElement?.blur());
        await page.mouse.move(0, 0);
        await input.evaluate((element) => element.scrollIntoView({ block: "center" }));
        const clip = await input.evaluate((element, role) => {
          const cell = element.closest("td");
          if (cell) {
            const box = cell.getBoundingClientRect();
            return { x: box.x + 3, y: box.y + 3, width: box.width - 6, height: box.height - 6 };
          }
          const holder = element.closest("label") ?? element.parentElement;
          const walker = document.createTreeWalker(holder, NodeFilter.SHOW_TEXT);
          let node = walker.nextNode();
          while (node && !node.textContent.trim()) node = walker.nextNode();
          const range = document.createRange();
          range.selectNodeContents(node);
          const text = range.getBoundingClientRect();
          const width = role === "switch" ? 48 : 28;
          return { x: text.x - width - 2, y: text.y + text.height / 2 - 14, width, height: 28 };
        }, "checkbox");
        const count = await strong(page, await page.screenshot({ clip }));
        need(
          count >= 16,
          "nothing that shows where the unchecked control is reaches 3:1 (" + count + " pixels do)",
        );
      },
    },
    "a switch that is off shows": {
      criterion: "1.4.11",
      path: "/components/switch",
      reference:
        '<style>body{font:16px sans-serif;margin:24px;background:#fff;color:#000}@media (prefers-color-scheme: dark){body{background:#000;color:#fff}}label{display:flex;gap:10px;align-items:center;padding:20px 60px}input{width:16px;height:16px;margin:0}</style><label><input type="checkbox" role="switch" aria-label="Enable alerts"><span>Enable alerts</span></label>',
      test: async ({ page, root, need }) => {
        const area = (await page.locator(".docs-example").count())
          ? page.locator(".docs-example")
          : root;
        const strong = async (page, one, two) =>
          page.evaluate(
            async ([first, second]) => {
              const load = async (data) => {
                const image = new Image();
                image.src = "data:image/png;base64," + data;
                await image.decode();
                const canvas = document.createElement("canvas");
                canvas.width = image.width;
                canvas.height = image.height;
                const context = canvas.getContext("2d");
                context.drawImage(image, 0, 0);
                return context.getImageData(0, 0, image.width, image.height);
              };
              const light = (d, i) => {
                const [r, g, b] = [d[i], d[i + 1], d[i + 2]].map((v) =>
                  v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
                );
                return 0.2126 * r + 0.7152 * g + 0.0722 * b;
              };
              const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
              const a = await load(first);
              const b = second ? await load(second) : null;
              let behind = 0;
              if (!b) {
                const seen = new Map();
                for (let i = 0; i < a.data.length; i += 4) {
                  const key = a.data.slice(i, i + 3).join();
                  seen.set(key, (seen.get(key) ?? 0) + 1);
                }
                const [most] = [...seen].sort((x, y) => y[1] - x[1])[0];
                behind = light(most.split(",").map(Number), 0);
              }
              let count = 0;
              for (let y = 0; y < Math.min(a.height, b?.height ?? a.height); y++)
                for (let x = 0; x < Math.min(a.width, b?.width ?? a.width); x++) {
                  const i = (y * a.width + x) * 4;
                  const other = b ? light(b.data, (y * b.width + x) * 4) : behind;
                  if (ratio(light(a.data, i), other) >= 2.95) count++;
                }
              return count;
            },
            [one.toString("base64"), two ? two.toString("base64") : ""],
          );
        const input = area.getByRole("switch", { name: "Enable alerts" }).first();
        await input.waitFor({ state: "attached" });
        await input.scrollIntoViewIfNeeded();
        if (await input.isChecked()) await input.evaluate((element) => element.click());
        need(!(await input.isChecked()), "the control did not turn off");
        await page.evaluate(() => document.activeElement?.blur());
        await page.mouse.move(0, 0);
        await input.evaluate((element) => element.scrollIntoView({ block: "center" }));
        const clip = await input.evaluate((element, role) => {
          const cell = element.closest("td");
          if (cell) {
            const box = cell.getBoundingClientRect();
            return { x: box.x + 3, y: box.y + 3, width: box.width - 6, height: box.height - 6 };
          }
          const holder = element.closest("label") ?? element.parentElement;
          const walker = document.createTreeWalker(holder, NodeFilter.SHOW_TEXT);
          let node = walker.nextNode();
          while (node && !node.textContent.trim()) node = walker.nextNode();
          const range = document.createRange();
          range.selectNodeContents(node);
          const text = range.getBoundingClientRect();
          const width = role === "switch" ? 48 : 28;
          return { x: text.x - width - 2, y: text.y + text.height / 2 - 14, width, height: 28 };
        }, "switch");
        const count = await strong(page, await page.screenshot({ clip }));
        need(
          count >= 16,
          "nothing that shows where the unchecked control is reaches 3:1 (" + count + " pixels do)",
        );
      },
    },
  },
  "faint-rating-stars": {
    "the stars not yet chosen show": {
      criterion: "1.4.11",
      path: "/components/rating",
      reference:
        '<style>body{font:16px sans-serif;margin:24px;background:#fff;color:#000}@media (prefers-color-scheme: dark){body{background:#000;color:#fff}}button{background:none;border:0;padding:4px;color:#767676}button.on{color:#8a5a00}@media (prefers-color-scheme: dark){button{color:#999}button.on{color:#fbbf24}}</style><div><button class="on" aria-label="1" onclick="for (const b of this.parentElement.children) b.className = Number(b.ariaLabel) <= 1 ? \'on\' : \'\'"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/></svg></button><button class="on" aria-label="2" onclick="for (const b of this.parentElement.children) b.className = Number(b.ariaLabel) <= 2 ? \'on\' : \'\'"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/></svg></button><button class="on" aria-label="3" onclick="for (const b of this.parentElement.children) b.className = Number(b.ariaLabel) <= 3 ? \'on\' : \'\'"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/></svg></button><button class="" aria-label="4" onclick="for (const b of this.parentElement.children) b.className = Number(b.ariaLabel) <= 4 ? \'on\' : \'\'"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/></svg></button><button class="" aria-label="5" onclick="for (const b of this.parentElement.children) b.className = Number(b.ariaLabel) <= 5 ? \'on\' : \'\'"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/></svg></button></div>',
      test: async ({ page, root, need }) => {
        const area = (await page.locator(".docs-example").count())
          ? page.locator(".docs-example")
          : root;
        const stars = area.locator("svg");
        await stars.nth(4).waitFor();

        for (const index of [3, 4]) {
          const ratio = await stars.nth(index).evaluate((element) => {
            const context = document
              .createElement("canvas")
              .getContext("2d", { willReadFrequently: true });
            const parse = (color) => {
              context.clearRect(0, 0, 1, 1);
              context.fillStyle = color;
              context.fillRect(0, 0, 1, 1);
              const d = context.getImageData(0, 0, 1, 1).data;
              return [d[0], d[1], d[2], d[3] / 255];
            };
            const over = (top, under) =>
              [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3]));
            const light = (color) => {
              const [r, g, b] = color.map((v) =>
                v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
              );
              return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            const layers = [];
            const from = element.tagName.toLowerCase() === "svg" ? element.parentElement : element;
            for (let node = from; node; node = node.parentElement) {
              const c = parse(getComputedStyle(node).backgroundColor);
              layers.push(c);
              if (c[3] === 1) break;
            }
            const behind = layers
              .reverse()
              .reduce(
                (under, c) => over(c, under),
                matchMedia("(prefers-color-scheme: dark)").matches ? [18, 18, 18] : [255, 255, 255],
              );
            const shapes = [
              ...element.querySelectorAll("path, circle, rect, line, polyline, polygon, ellipse"),
            ];
            let best = 1;
            for (const shape of shapes.length ? shapes : [element]) {
              const style = getComputedStyle(shape);
              let alpha = 1;
              for (let node = shape; node; node = node.parentElement)
                alpha *= Number(getComputedStyle(node).opacity);
              let paints = [style.color];
              if (shapes.length)
                paints = [
                  style.fill !== "none" ? style.fill : "",
                  style.stroke !== "none" && parseFloat(style.strokeWidth) > 0 ? style.stroke : "",
                ].filter(Boolean);
              for (const paint of paints) {
                const c = parse(paint);
                const [high, low] = [
                  light(over([c[0], c[1], c[2], c[3] * alpha], behind)),
                  light(behind),
                ].sort((a, b) => b - a);
                best = Math.max(best, (high + 0.05) / (low + 0.05));
              }
            }
            return best;
          });
          need(
            ratio >= 3,
            "star " + (index + 1) + " is " + ratio.toFixed(2) + ":1 against the page",
          );
        }
      },
    },
    "the chosen stars show": {
      criterion: "1.4.11",
      path: "/components/rating",
      reference:
        '<style>body{font:16px sans-serif;margin:24px;background:#fff;color:#000}@media (prefers-color-scheme: dark){body{background:#000;color:#fff}}button{background:none;border:0;padding:4px;color:#767676}button.on{color:#8a5a00}@media (prefers-color-scheme: dark){button{color:#999}button.on{color:#fbbf24}}</style><div><button class="on" aria-label="1" onclick="for (const b of this.parentElement.children) b.className = Number(b.ariaLabel) <= 1 ? \'on\' : \'\'"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/></svg></button><button class="on" aria-label="2" onclick="for (const b of this.parentElement.children) b.className = Number(b.ariaLabel) <= 2 ? \'on\' : \'\'"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/></svg></button><button class="on" aria-label="3" onclick="for (const b of this.parentElement.children) b.className = Number(b.ariaLabel) <= 3 ? \'on\' : \'\'"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/></svg></button><button class="" aria-label="4" onclick="for (const b of this.parentElement.children) b.className = Number(b.ariaLabel) <= 4 ? \'on\' : \'\'"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/></svg></button><button class="" aria-label="5" onclick="for (const b of this.parentElement.children) b.className = Number(b.ariaLabel) <= 5 ? \'on\' : \'\'"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/></svg></button></div>',
      test: async ({ page, root, need }) => {
        const area = (await page.locator(".docs-example").count())
          ? page.locator(".docs-example")
          : root;
        const stars = area.locator("svg");
        await stars.nth(4).waitFor();

        for (const index of [0, 1, 2]) {
          const ratio = await stars.nth(index).evaluate((element) => {
            const context = document
              .createElement("canvas")
              .getContext("2d", { willReadFrequently: true });
            const parse = (color) => {
              context.clearRect(0, 0, 1, 1);
              context.fillStyle = color;
              context.fillRect(0, 0, 1, 1);
              const d = context.getImageData(0, 0, 1, 1).data;
              return [d[0], d[1], d[2], d[3] / 255];
            };
            const over = (top, under) =>
              [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3]));
            const light = (color) => {
              const [r, g, b] = color.map((v) =>
                v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
              );
              return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            const layers = [];
            const from = element.tagName.toLowerCase() === "svg" ? element.parentElement : element;
            for (let node = from; node; node = node.parentElement) {
              const c = parse(getComputedStyle(node).backgroundColor);
              layers.push(c);
              if (c[3] === 1) break;
            }
            const behind = layers
              .reverse()
              .reduce(
                (under, c) => over(c, under),
                matchMedia("(prefers-color-scheme: dark)").matches ? [18, 18, 18] : [255, 255, 255],
              );
            const shapes = [
              ...element.querySelectorAll("path, circle, rect, line, polyline, polygon, ellipse"),
            ];
            let best = 1;
            for (const shape of shapes.length ? shapes : [element]) {
              const style = getComputedStyle(shape);
              let alpha = 1;
              for (let node = shape; node; node = node.parentElement)
                alpha *= Number(getComputedStyle(node).opacity);
              let paints = [style.color];
              if (shapes.length)
                paints = [
                  style.fill !== "none" ? style.fill : "",
                  style.stroke !== "none" && parseFloat(style.strokeWidth) > 0 ? style.stroke : "",
                ].filter(Boolean);
              for (const paint of paints) {
                const c = parse(paint);
                const [high, low] = [
                  light(over([c[0], c[1], c[2], c[3] * alpha], behind)),
                  light(behind),
                ].sort((a, b) => b - a);
                best = Math.max(best, (high + 0.05) / (low + 0.05));
              }
            }
            return best;
          });
          need(
            ratio >= 3,
            "star " + (index + 1) + " is " + ratio.toFixed(2) + ":1 against the page",
          );
        }
      },
    },
  },
  "faint-pressed-state": {
    "a pressed toggle button looks different": {
      criterion: "1.4.11",
      path: "/components/toggle-button",
      reference:
        '<style>body{font:16px sans-serif;margin:24px;background:#fff;color:#000}@media (prefers-color-scheme: dark){body{background:#000;color:#fff}}button{font:inherit;border:0;background:#fff;color:#000;padding:8px 12px;margin:4px}button[aria-pressed=true]{background:#000;color:#fff}@media (prefers-color-scheme: dark){button{background:#000;color:#fff}button[aria-pressed=true]{background:#fff;color:#000}}</style><div><button aria-pressed="false" onclick="this.ariaPressed = String(this.ariaPressed !== \'true\')">Bold</button></div>',
      test: async ({ page, root, need }) => {
        const area = (await page.locator(".docs-example").count())
          ? page.locator(".docs-example")
          : root;
        const strong = async (page, one, two) =>
          page.evaluate(
            async ([first, second]) => {
              const load = async (data) => {
                const image = new Image();
                image.src = "data:image/png;base64," + data;
                await image.decode();
                const canvas = document.createElement("canvas");
                canvas.width = image.width;
                canvas.height = image.height;
                const context = canvas.getContext("2d");
                context.drawImage(image, 0, 0);
                return context.getImageData(0, 0, image.width, image.height);
              };
              const light = (d, i) => {
                const [r, g, b] = [d[i], d[i + 1], d[i + 2]].map((v) =>
                  v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
                );
                return 0.2126 * r + 0.7152 * g + 0.0722 * b;
              };
              const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
              const a = await load(first);
              const b = second ? await load(second) : null;
              let behind = 0;
              if (!b) {
                const seen = new Map();
                for (let i = 0; i < a.data.length; i += 4) {
                  const key = a.data.slice(i, i + 3).join();
                  seen.set(key, (seen.get(key) ?? 0) + 1);
                }
                const [most] = [...seen].sort((x, y) => y[1] - x[1])[0];
                behind = light(most.split(",").map(Number), 0);
              }
              let count = 0;
              for (let y = 0; y < Math.min(a.height, b?.height ?? a.height); y++)
                for (let x = 0; x < Math.min(a.width, b?.width ?? a.width); x++) {
                  const i = (y * a.width + x) * 4;
                  const other = b ? light(b.data, (y * b.width + x) * 4) : behind;
                  if (ratio(light(a.data, i), other) >= 2.95) count++;
                }
              return count;
            },
            [one.toString("base64"), two ? two.toString("base64") : ""],
          );
        const named = (name) =>
          area
            .getByRole("button", { name, exact: true })
            .or(area.getByRole("radio", { name, exact: true }))
            .first();
        const button = named("Bold");
        await button.waitFor();
        const isOn = () =>
          button.evaluate(
            (element) =>
              element.getAttribute("aria-pressed") === "true" ||
              element.getAttribute("aria-checked") === "true",
          );
        const shot = async () => {
          await page.evaluate(() => document.activeElement?.blur());
          await page.mouse.move(0, 0);
          return button.screenshot();
        };
        if (!(await isOn())) await button.click();
        need(await isOn(), "Bold did not turn on");
        const on = await shot();
        await named("Bold").click();
        need(!(await isOn()), "Bold did not turn off");
        const count = await strong(page, on, await shot());
        need(
          count >= 16,
          "pressed and not pressed Bold differ by nothing that reaches 3:1 (" +
            count +
            " pixels do)",
        );
      },
    },
    "the chosen alignment looks different": {
      criterion: "1.4.11",
      path: "/components/toolbar",
      reference:
        '<style>body{font:16px sans-serif;margin:24px;background:#fff;color:#000}@media (prefers-color-scheme: dark){body{background:#000;color:#fff}}button{font:inherit;border:0;background:#fff;color:#000;padding:8px 12px;margin:4px}button[aria-pressed=true]{background:#000;color:#fff}@media (prefers-color-scheme: dark){button{background:#000;color:#fff}button[aria-pressed=true]{background:#fff;color:#000}}</style><div><button aria-pressed="true" onclick="for (const b of this.parentElement.children) b.ariaPressed = String(b === this)">Left</button><button aria-pressed="false" onclick="for (const b of this.parentElement.children) b.ariaPressed = String(b === this)">Center</button></div>',
      test: async ({ page, root, need }) => {
        const area = (await page.locator(".docs-example").count())
          ? page.locator(".docs-example")
          : root;
        const strong = async (page, one, two) =>
          page.evaluate(
            async ([first, second]) => {
              const load = async (data) => {
                const image = new Image();
                image.src = "data:image/png;base64," + data;
                await image.decode();
                const canvas = document.createElement("canvas");
                canvas.width = image.width;
                canvas.height = image.height;
                const context = canvas.getContext("2d");
                context.drawImage(image, 0, 0);
                return context.getImageData(0, 0, image.width, image.height);
              };
              const light = (d, i) => {
                const [r, g, b] = [d[i], d[i + 1], d[i + 2]].map((v) =>
                  v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
                );
                return 0.2126 * r + 0.7152 * g + 0.0722 * b;
              };
              const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
              const a = await load(first);
              const b = second ? await load(second) : null;
              let behind = 0;
              if (!b) {
                const seen = new Map();
                for (let i = 0; i < a.data.length; i += 4) {
                  const key = a.data.slice(i, i + 3).join();
                  seen.set(key, (seen.get(key) ?? 0) + 1);
                }
                const [most] = [...seen].sort((x, y) => y[1] - x[1])[0];
                behind = light(most.split(",").map(Number), 0);
              }
              let count = 0;
              for (let y = 0; y < Math.min(a.height, b?.height ?? a.height); y++)
                for (let x = 0; x < Math.min(a.width, b?.width ?? a.width); x++) {
                  const i = (y * a.width + x) * 4;
                  const other = b ? light(b.data, (y * b.width + x) * 4) : behind;
                  if (ratio(light(a.data, i), other) >= 2.95) count++;
                }
              return count;
            },
            [one.toString("base64"), two ? two.toString("base64") : ""],
          );
        const named = (name) =>
          area
            .getByRole("button", { name, exact: true })
            .or(area.getByRole("radio", { name, exact: true }))
            .first();
        const button = named("Left");
        await button.waitFor();
        const isOn = () =>
          button.evaluate(
            (element) =>
              element.getAttribute("aria-pressed") === "true" ||
              element.getAttribute("aria-checked") === "true",
          );
        const shot = async () => {
          await page.evaluate(() => document.activeElement?.blur());
          await page.mouse.move(0, 0);
          return button.screenshot();
        };
        if (!(await isOn())) await button.click();
        need(await isOn(), "Left did not turn on");
        const on = await shot();
        await named("Center").click();
        need(!(await isOn()), "Left did not turn off");
        const count = await strong(page, on, await shot());
        need(
          count >= 16,
          "pressed and not pressed Left differ by nothing that reaches 3:1 (" +
            count +
            " pixels do)",
        );
      },
    },
  },
};
