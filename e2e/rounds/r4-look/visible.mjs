// The handle that resizes must be seen.
export default {
  "faint-resize-handles": {
    "the sidebar divider is visible": {
      criterion: "1.4.11",
      path: "/components/resizer",
      reference:
        '<style>.box{display:flex;height:160px;width:448px}.side{position:relative;width:180px}[role=separator]{position:absolute;top:0;bottom:0;right:0;width:6px;background:#555}@media (prefers-color-scheme:dark){body{background:#000;color:#fff}[role=separator]{background:#aaa}}</style><div class="box"><div class="side">Sidebar<div role="separator" tabindex="0" aria-orientation="vertical" aria-valuenow="180" aria-label="Sidebar"></div></div><div>Content</div></div>',
      test: async ({ page, root, need }) => {
        const handle = root.getByRole("separator", { name: /sidebar/i }).nth(0);
        await handle.scrollIntoViewIfNeeded();
        await page.mouse.move(0, 0);
        await page.waitForTimeout(200);
        const box = await handle.boundingBox();
        const clip = { x: box.x - 8, y: box.y, width: box.width + 16, height: box.height };
        const shot = (await page.screenshot({ clip })).toString("base64");
        const count = await page.evaluate(
          async ([data, inner]) => {
            const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
            const image = await createImageBitmap(blob);
            const context = new OffscreenCanvas(image.width, image.height).getContext("2d");
            context.drawImage(image, 0, 0);
            const {
              data: all,
              width,
              height,
            } = context.getImageData(0, 0, image.width, image.height);
            const light = (i) =>
              [0.2126, 0.7152, 0.0722].reduce((sum, weight, c) => {
                const v = all[i + c] / 255;
                return sum + weight * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
              }, 0);
            const seen = new Map();
            for (let i = 0; i < all.length; i += 4) {
              const key = all.slice(i, i + 3).join();
              seen.set(key, { at: i, n: (seen.get(key)?.n ?? 0) + 1 });
            }
            const back = light([...seen.values()].sort((a, b) => b.n - a.n)[0].at);
            let found = 0;
            for (let y = 1; y < height - 1; y += 1)
              for (let x = 8; x < Math.min(8 + inner, width); x += 1) {
                const own = light((y * width + x) * 4);
                if ((Math.max(own, back) + 0.05) / (Math.min(own, back) + 0.05) >= 3) found += 1;
              }
            return found;
          },
          [shot, Math.floor(box.width)],
        );
        need(
          count >= 12,
          `only ${count} pixels of the resize handle reach 3:1 against what is behind it`,
        );
      },
    },
    "a column resize handle is visible": {
      criterion: "1.4.11",
      path: "/components/table",
      reference:
        '<style>table{border-collapse:collapse}th{position:relative;width:160px;height:40px;text-align:left}[role=separator]{position:absolute;top:0;bottom:0;right:0;width:24px;display:grid;place-items:center}[role=separator]::after{content:"";width:1px;height:16px;background:#555}@media (prefers-color-scheme:dark){body{background:#000;color:#fff}[role=separator]::after{background:#aaa}}</style><table><tr><th>Name<div role="separator" tabindex="0" aria-orientation="vertical" aria-valuenow="160" aria-label="Resize Name column"></div></th><th>Role<div role="separator" tabindex="0" aria-orientation="vertical" aria-valuenow="160" aria-label="Resize Role column"></div></th><th>Team<div role="separator" tabindex="0" aria-orientation="vertical" aria-valuenow="160" aria-label="Resize Team column"></div></th><th>Actions</th></tr></table>',
      test: async ({ page, root, need }) => {
        const handle = root.getByRole("separator", { name: /^Resize .* column$/ }).nth(0);
        await handle.scrollIntoViewIfNeeded();
        await page.mouse.move(0, 0);
        await page.waitForTimeout(200);
        const box = await handle.boundingBox();
        const clip = { x: box.x - 8, y: box.y, width: box.width + 16, height: box.height };
        const shot = (await page.screenshot({ clip })).toString("base64");
        const count = await page.evaluate(
          async ([data, inner]) => {
            const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
            const image = await createImageBitmap(blob);
            const context = new OffscreenCanvas(image.width, image.height).getContext("2d");
            context.drawImage(image, 0, 0);
            const {
              data: all,
              width,
              height,
            } = context.getImageData(0, 0, image.width, image.height);
            const light = (i) =>
              [0.2126, 0.7152, 0.0722].reduce((sum, weight, c) => {
                const v = all[i + c] / 255;
                return sum + weight * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
              }, 0);
            const seen = new Map();
            for (let i = 0; i < all.length; i += 4) {
              const key = all.slice(i, i + 3).join();
              seen.set(key, { at: i, n: (seen.get(key)?.n ?? 0) + 1 });
            }
            const back = light([...seen.values()].sort((a, b) => b.n - a.n)[0].at);
            let found = 0;
            for (let y = 1; y < height - 1; y += 1)
              for (let x = 8; x < Math.min(8 + inner, width); x += 1) {
                const own = light((y * width + x) * 4);
                if ((Math.max(own, back) + 0.05) / (Math.min(own, back) + 0.05) >= 3) found += 1;
              }
            return found;
          },
          [shot, Math.floor(box.width)],
        );
        need(
          count >= 12,
          `only ${count} pixels of the resize handle reach 3:1 against what is behind it`,
        );
      },
    },
  },
};
