// The highlighted option in a popup list must be seen.
export default {
  "faint-active-option": {
    "combobox highlight is visible": {
      criterion: "1.4.11",
      path: "/components/combobox",
      reference:
        '<style>li{list-style:none;padding:8px;outline-offset:-2px}li[data-on]{outline:2px solid #000;background:#eee}</style><label>Destination <input id="q" role="combobox" aria-expanded="true" aria-controls="l" aria-activedescendant="o0"></label><ul id="l" role="listbox"><li role="option" id="o0">Alpha</li><li role="option" id="o1">Bravo</li><li role="option" id="o2">Charlie</li><li role="option" id="o3">Delta</li></ul><script>let at=0;const q=document.getElementById("q"),o=[...document.querySelectorAll("[role=option]")];const show=()=>{o.forEach((e,i)=>e.toggleAttribute("data-on",i===at));q.setAttribute("aria-activedescendant",o[at].id)};show();q.addEventListener("keydown",e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();at=(at+(e.key==="ArrowUp"?o.length-1:1))%o.length;show()}});addEventListener("keydown",e=>{if(e.ctrlKey&&e.key==="k"){e.preventDefault();q.focus()}})</script>',
      test: async ({ page, need }) => {
        await page.addStyleTag({ content: "* { caret-color: transparent !important }" });
        await page.getByRole("combobox").first().focus();
        const at = () =>
          page.evaluate(() => {
            const focus = document.activeElement;
            const id = focus?.getAttribute("aria-activedescendant");
            const item = id ? document.getElementById(id) : focus;
            item?.scrollIntoView({ block: "nearest" });
            return item?.id;
          });
        await page.mouse.move(0, 0);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(300);
        const id = await at();
        const item = page.locator(`[id="${id}"]`);
        const shot = async () => {
          await item.scrollIntoViewIfNeeded();
          const box = await item.boundingBox();
          const clip = { x: box.x - 4, y: box.y - 4, width: box.width + 8, height: box.height + 8 };
          await page.mouse.move(0, 0);
          return (await page.screenshot({ clip })).toString("base64");
        };
        const marked = await shot();
        await page.keyboard.press("ArrowUp");
        await page.waitForTimeout(300);
        if ((await at()) === id) throw new Error("ArrowUp did not move the highlight");
        const plain = await shot();
        const changed = await page.evaluate(
          async (images) => {
            const [one, two] = await Promise.all(
              images.map(async (data) => {
                const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
                const image = await createImageBitmap(blob);
                const context = new OffscreenCanvas(image.width, image.height).getContext("2d");
                context.drawImage(image, 0, 0);
                return context.getImageData(0, 0, image.width, image.height).data;
              }),
            );
            const light = (data, i) =>
              [0.2126, 0.7152, 0.0722].reduce((sum, weight, c) => {
                const v = data[i + c] / 255;
                return sum + weight * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
              }, 0);
            let count = 0;
            for (let i = 0; i < one.length; i += 4) {
              const [a, b] = [light(one, i), light(two, i)];
              if ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 3) count += 1;
            }
            return count;
          },
          [marked, plain],
        );
        need(
          changed >= 60,
          `the highlighted option differs from itself unhighlighted by 3:1 in only ${changed} pixels`,
        );
      },
    },
    "mention list highlight is visible": {
      criterion: "1.4.11",
      path: "/components/mention-field",
      reference:
        '<style>li{list-style:none;padding:8px;outline-offset:-2px}li[data-on]{outline:2px solid #000;background:#eee}</style><label>Message <input id="q" role="combobox" aria-expanded="true" aria-controls="l" aria-activedescendant="o0"></label><ul id="l" role="listbox"><li role="option" id="o0">Alpha</li><li role="option" id="o1">Bravo</li><li role="option" id="o2">Charlie</li><li role="option" id="o3">Delta</li></ul><script>let at=0;const q=document.getElementById("q"),o=[...document.querySelectorAll("[role=option]")];const show=()=>{o.forEach((e,i)=>e.toggleAttribute("data-on",i===at));q.setAttribute("aria-activedescendant",o[at].id)};show();q.addEventListener("keydown",e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();at=(at+(e.key==="ArrowUp"?o.length-1:1))%o.length;show()}});addEventListener("keydown",e=>{if(e.ctrlKey&&e.key==="k"){e.preventDefault();q.focus()}})</script>',
      test: async ({ page, root, need }) => {
        await page.addStyleTag({ content: "* { caret-color: transparent !important }" });
        await root.getByRole("textbox").or(root.getByRole("combobox")).first().focus();
        await page.keyboard.press("Control+End");
        await page.keyboard.type(" @");
        const at = () =>
          page.evaluate(() => {
            const focus = document.activeElement;
            const id = focus?.getAttribute("aria-activedescendant");
            const item = id ? document.getElementById(id) : focus;
            item?.scrollIntoView({ block: "nearest" });
            return item?.id;
          });
        await page.mouse.move(0, 0);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(300);
        const id = await at();
        const item = page.locator(`[id="${id}"]`);
        const shot = async () => {
          await item.scrollIntoViewIfNeeded();
          const box = await item.boundingBox();
          const clip = { x: box.x - 4, y: box.y - 4, width: box.width + 8, height: box.height + 8 };
          await page.mouse.move(0, 0);
          return (await page.screenshot({ clip })).toString("base64");
        };
        const marked = await shot();
        await page.keyboard.press("ArrowUp");
        await page.waitForTimeout(300);
        if ((await at()) === id) throw new Error("ArrowUp did not move the highlight");
        const plain = await shot();
        const changed = await page.evaluate(
          async (images) => {
            const [one, two] = await Promise.all(
              images.map(async (data) => {
                const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
                const image = await createImageBitmap(blob);
                const context = new OffscreenCanvas(image.width, image.height).getContext("2d");
                context.drawImage(image, 0, 0);
                return context.getImageData(0, 0, image.width, image.height).data;
              }),
            );
            const light = (data, i) =>
              [0.2126, 0.7152, 0.0722].reduce((sum, weight, c) => {
                const v = data[i + c] / 255;
                return sum + weight * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
              }, 0);
            let count = 0;
            for (let i = 0; i < one.length; i += 4) {
              const [a, b] = [light(one, i), light(two, i)];
              if ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 3) count += 1;
            }
            return count;
          },
          [marked, plain],
        );
        need(
          changed >= 60,
          `the highlighted option differs from itself unhighlighted by 3:1 in only ${changed} pixels`,
        );
      },
    },
    "site search highlight is visible": {
      criterion: "1.4.11",
      path: "/",
      reference:
        '<style>li{list-style:none;padding:8px;outline-offset:-2px}li[data-on]{outline:2px solid #000;background:#eee}</style><label>Search docs <input id="q" role="combobox" aria-expanded="true" aria-controls="l" aria-activedescendant="o0"></label><ul id="l" role="listbox"><li role="option" id="o0">Alpha</li><li role="option" id="o1">Bravo</li><li role="option" id="o2">Charlie</li><li role="option" id="o3">Delta</li></ul><script>let at=0;const q=document.getElementById("q"),o=[...document.querySelectorAll("[role=option]")];const show=()=>{o.forEach((e,i)=>e.toggleAttribute("data-on",i===at));q.setAttribute("aria-activedescendant",o[at].id)};show();q.addEventListener("keydown",e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();at=(at+(e.key==="ArrowUp"?o.length-1:1))%o.length;show()}});addEventListener("keydown",e=>{if(e.ctrlKey&&e.key==="k"){e.preventDefault();q.focus()}})</script>',
      test: async ({ page, need }) => {
        await page.addStyleTag({ content: "* { caret-color: transparent !important }" });
        await page.keyboard.press("Control+k");
        await page.waitForTimeout(500);
        await page.keyboard.type("se");
        await page.waitForTimeout(500);
        const at = () =>
          page.evaluate(() => {
            const focus = document.activeElement;
            const id = focus?.getAttribute("aria-activedescendant");
            const item = id ? document.getElementById(id) : focus;
            item?.scrollIntoView({ block: "nearest" });
            return item?.id;
          });
        await page.mouse.move(0, 0);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(300);
        const id = await at();
        const item = page.locator(`[id="${id}"]`);
        const shot = async () => {
          await item.scrollIntoViewIfNeeded();
          const box = await item.boundingBox();
          const clip = { x: box.x - 4, y: box.y - 4, width: box.width + 8, height: box.height + 8 };
          await page.mouse.move(0, 0);
          return (await page.screenshot({ clip })).toString("base64");
        };
        const marked = await shot();
        await page.keyboard.press("ArrowUp");
        await page.waitForTimeout(300);
        if ((await at()) === id) throw new Error("ArrowUp did not move the highlight");
        const plain = await shot();
        const changed = await page.evaluate(
          async (images) => {
            const [one, two] = await Promise.all(
              images.map(async (data) => {
                const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
                const image = await createImageBitmap(blob);
                const context = new OffscreenCanvas(image.width, image.height).getContext("2d");
                context.drawImage(image, 0, 0);
                return context.getImageData(0, 0, image.width, image.height).data;
              }),
            );
            const light = (data, i) =>
              [0.2126, 0.7152, 0.0722].reduce((sum, weight, c) => {
                const v = data[i + c] / 255;
                return sum + weight * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
              }, 0);
            let count = 0;
            for (let i = 0; i < one.length; i += 4) {
              const [a, b] = [light(one, i), light(two, i)];
              if ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 3) count += 1;
            }
            return count;
          },
          [marked, plain],
        );
        need(
          changed >= 60,
          `the highlighted option differs from itself unhighlighted by 3:1 in only ${changed} pixels`,
        );
      },
    },
  },
};
