// Cases of round 2, look. See e2e/rounds/run.mjs.
export default {
  "search-docs-hover": {
    "the header's Search docs label stays readable under the pointer in dark mode": {
      criterion: "1.4.3",
      path: "/components",
      scheme: "dark",
      width: 1280,
      reference:
        "<style>body{margin:0;padding:24px;background:#fff;color:#111;font:16px sans-serif}button{font:inherit;background:#fff;color:#111}@media (prefers-color-scheme: dark){body,button{background:#111;color:#eee}} kbd{color:inherit} button:hover{background:#eee;color:#111}@media (prefers-color-scheme: dark){button:hover{background:#333;color:#fff}}</style><header><button>Search docs <kbd>\u2318K</kbd></button></header><main>Page</main>",
      test: async ({ page, need, contrast }) => {
        await page.addStyleTag({ content: "*{transition:none!important}" });
        const button = page.getByRole("button", { name: /Search docs/ });
        await button.hover();
        const text = button.getByText("Search docs");
        if ((await text.count()) === 0) return;
        const ratio = await contrast(text, "color");
        need(
          ratio >= 4.5,
          `hovered "${await text.innerText()}" in the header's search button has contrast ${ratio.toFixed(2)}, needs 4.5`,
        );
      },
    },
  },
  "faint-hover-text": {
    "days of the calendar stay readable under the pointer": {
      criterion: "1.4.3",
      path: "/components/calendar",
      reference:
        '<style>body{margin:0;padding:24px;background:#fff;color:#111;font:16px sans-serif}button{font:inherit;background:#fff;color:#111}@media (prefers-color-scheme: dark){body,button{background:#111;color:#eee}} button{border:0;width:36px;height:36px;color:#555} button:hover{background:#eee}@media (prefers-color-scheme: dark){button{color:#bbb}button:hover{background:#333}}</style><table role="grid" aria-label="July"><tr><td><button>28</button></td><td><button>29</button></td><td><button>30</button></td><td><button>1</button></td><td><button>2</button></td><td><button>3</button></td><td><button>4</button></td></tr></table>',
      test: async ({ page, need, contrast }) => {
        await page.addStyleTag({ content: "*{transition:none!important}" });
        const buttons = page.getByRole("grid").first().getByRole("button");
        await buttons.first().waitFor();
        for (let index = 0; index < 7; index += 1) {
          const day = buttons.nth(index);
          if (await day.isDisabled()) continue;
          await day.hover();
          const ratio = await contrast(day, "color");
          need(
            ratio >= 4.5,
            `hovered day ${await day.innerText()} of the first week has contrast ${ratio.toFixed(2)}, needs 4.5`,
          );
        }
      },
    },
  },
  "faint-state-icons": {
    "the tree grid's open-folder chevron can be seen": {
      criterion: "1.4.11",
      path: "/components/tree-grid",
      reference:
        '<style>body{margin:0;padding:24px;background:#fff;color:#111;font:16px sans-serif}button{font:inherit;background:#fff;color:#111}@media (prefers-color-scheme: dark){body,button{background:#111;color:#eee}} svg,.m{color:#555}@media (prefers-color-scheme: dark){svg,.m{color:#bbb}}</style><table role="treegrid"><tr><th>Name</th></tr><tr><td role="gridcell"><span class="m" aria-hidden="true" style="display:inline-block">\u25be</span> src</td></tr></table>',
      test: async ({ page, root, need }) => {
        await page.addStyleTag({ content: "*{transition:none!important}" });
        const strongest = async (mark) => {
          await mark.evaluate((element) => (element.style.zoom = "4"));
          const shot = (await mark.screenshot()).toString("base64");
          return page.evaluate(async (data) => {
            const image = new Image();
            image.src = `data:image/png;base64,${data}`;
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext("2d", { willReadFrequently: true });
            context.drawImage(image, 0, 0);
            const pixels = context.getImageData(0, 0, image.width, image.height).data;
            const counts = new Map();
            for (let at = 0; at < pixels.length; at += 4) {
              const key = `${pixels[at]},${pixels[at + 1]},${pixels[at + 2]}`;
              counts.set(key, (counts.get(key) ?? 0) + 1);
            }
            const luminance = (key) => {
              const [red, green, blue] = key.split(",").map((value) => {
                const share = value / 255;
                return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
              });
              return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
            };
            const behind = luminance([...counts].sort((one, two) => two[1] - one[1])[0][0]);
            let best = 1;
            for (const key of counts.keys()) {
              const [light, dark] = [luminance(key), behind].sort((one, two) => two - one);
              best = Math.max(best, (light + 0.05) / (dark + 0.05));
            }
            return best;
          }, shot);
        };
        const mark = root
          .getByRole("row")
          .filter({ hasText: "src" })
          .first()
          .locator("[aria-hidden=true]")
          .first();
        const ratio = await strongest(mark);
        need(
          ratio >= 3,
          `the tree grid's open-folder chevron has contrast ${ratio.toFixed(2)}, needs 3`,
        );
      },
    },
    "the not-included mark of the comparison can be seen": {
      criterion: "1.4.11",
      path: "/components/comparison",
      reference:
        '<style>body{margin:0;padding:24px;background:#fff;color:#111;font:16px sans-serif}button{font:inherit;background:#fff;color:#111}@media (prefers-color-scheme: dark){body,button{background:#111;color:#eee}} svg,.m{color:#555}@media (prefers-color-scheme: dark){svg,.m{color:#bbb}}</style><table><tr><th>Priority support</th><td><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.5"/></svg><span style="position:absolute;left:-999px">Not included</span></td></tr></table>',
      test: async ({ page, root, need }) => {
        await page.addStyleTag({ content: "*{transition:none!important}" });
        const strongest = async (mark) => {
          await mark.evaluate((element) => (element.style.zoom = "4"));
          const shot = (await mark.screenshot()).toString("base64");
          return page.evaluate(async (data) => {
            const image = new Image();
            image.src = `data:image/png;base64,${data}`;
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext("2d", { willReadFrequently: true });
            context.drawImage(image, 0, 0);
            const pixels = context.getImageData(0, 0, image.width, image.height).data;
            const counts = new Map();
            for (let at = 0; at < pixels.length; at += 4) {
              const key = `${pixels[at]},${pixels[at + 1]},${pixels[at + 2]}`;
              counts.set(key, (counts.get(key) ?? 0) + 1);
            }
            const luminance = (key) => {
              const [red, green, blue] = key.split(",").map((value) => {
                const share = value / 255;
                return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
              });
              return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
            };
            const behind = luminance([...counts].sort((one, two) => two[1] - one[1])[0][0]);
            let best = 1;
            for (const key of counts.keys()) {
              const [light, dark] = [luminance(key), behind].sort((one, two) => two - one);
              best = Math.max(best, (light + 0.05) / (dark + 0.05));
            }
            return best;
          }, shot);
        };
        const mark = root
          .getByRole("row", { name: /Priority support/ })
          .locator("svg")
          .first();
        const ratio = await strongest(mark);
        need(
          ratio >= 3,
          `the "not included" mark for Priority support has contrast ${ratio.toFixed(2)}, needs 3`,
        );
      },
    },
  },
};
