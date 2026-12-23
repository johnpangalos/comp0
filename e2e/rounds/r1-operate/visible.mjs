// Cases for the r1-operate tasks.
export default {
  "chart-tooltip-hoverable": {
    "bar chart tooltip stays when pointed at": {
      criterion: "1.4.13",
      path: "/components/bar-chart",
      reference:
        '<style>.m{position:relative;display:inline-block;margin:80px 40px}.m>.d{display:block;width:60px;height:60px;background:#246}.m [role=tooltip]{display:none;position:absolute;bottom:100%;left:0;width:200px;padding:8px;background:#000;color:#fff}.m:hover [role=tooltip]:not([data-off]){display:block}</style><div id=c></div><script>for(const n of [1,2,3,4,5,6]){const s=document.createElement("span");s.className="m";s.innerHTML=\'<span class=d role=img aria-label="Item: \'+n+\'"></span><span role=tooltip>Details of item \'+n+\'</span>\';c.append(s)}addEventListener("keydown",e=>{if(e.key==="Escape")for(const t of document.querySelectorAll("[role=tooltip]"))t.setAttribute("data-off","")});for(const d of document.querySelectorAll(".d"))d.addEventListener("pointerenter",()=>d.nextSibling.removeAttribute("data-off"));</script>',
      test: async ({ page, root, same }) => {
        const marks = root.getByRole("img", { name: /: / });
        await marks.first().waitFor();
        const at = async (index) => {
          const mark = marks.nth(index);
          await mark.scrollIntoViewIfNeeded();
          const point = await mark.evaluate((element) => {
            const box = element.getBoundingClientRect();
            for (const fy of [0.5, 0.75, 0.25, 0.9, 0.1])
              for (const fx of [0.5, 0.3, 0.7, 0.1, 0.9]) {
                const x = box.left + box.width * fx;
                const y = box.top + box.height * fy;
                if (element.contains(document.elementFromPoint(x, y))) return { x, y };
              }
            return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
          });
          await page.mouse.move(point.x, point.y);
        };
        const tip = page.getByRole("tooltip");
        const read = async () =>
          (await tip.count()) ? (await tip.first().textContent()).trim() : "";
        const onto = async () => {
          const box = await tip.first().boundingBox();
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          await page.waitForTimeout(700);
        };
        await at(2);
        await tip.first().waitFor();
        const before = await read();
        await onto();
        same(await read(), before, "tooltip text after the pointer moved onto the tooltip");
      },
    },
    "line chart tooltip stays when pointed at": {
      criterion: "1.4.13",
      path: "/components/line-chart",
      reference:
        '<style>.m{position:relative;display:inline-block;margin:80px 40px}.m>.d{display:block;width:60px;height:60px;background:#246}.m [role=tooltip]{display:none;position:absolute;bottom:100%;left:0;width:200px;padding:8px;background:#000;color:#fff}.m:hover [role=tooltip]:not([data-off]){display:block}</style><div id=c></div><script>for(const n of [1,2,3,4,5,6]){const s=document.createElement("span");s.className="m";s.innerHTML=\'<span class=d role=img aria-label="Item: \'+n+\'"></span><span role=tooltip>Details of item \'+n+\'</span>\';c.append(s)}addEventListener("keydown",e=>{if(e.key==="Escape")for(const t of document.querySelectorAll("[role=tooltip]"))t.setAttribute("data-off","")});for(const d of document.querySelectorAll(".d"))d.addEventListener("pointerenter",()=>d.nextSibling.removeAttribute("data-off"));</script>',
      test: async ({ page, root, same }) => {
        const marks = root.getByRole("img", { name: /: / });
        await marks.first().waitFor();
        const at = async (index) => {
          const mark = marks.nth(index);
          await mark.scrollIntoViewIfNeeded();
          const point = await mark.evaluate((element) => {
            const box = element.getBoundingClientRect();
            for (const fy of [0.5, 0.75, 0.25, 0.9, 0.1])
              for (const fx of [0.5, 0.3, 0.7, 0.1, 0.9]) {
                const x = box.left + box.width * fx;
                const y = box.top + box.height * fy;
                if (element.contains(document.elementFromPoint(x, y))) return { x, y };
              }
            return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
          });
          await page.mouse.move(point.x, point.y);
        };
        const tip = page.getByRole("tooltip");
        const read = async () =>
          (await tip.count()) ? (await tip.first().textContent()).trim() : "";
        const onto = async () => {
          const box = await tip.first().boundingBox();
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          await page.waitForTimeout(700);
        };
        await at(2);
        await tip.first().waitFor();
        const before = await read();
        await onto();
        same(await read(), before, "tooltip text after the pointer moved onto the tooltip");
      },
    },
  },
  "chart-arrow-reachability": {
    "keys reach every state": {
      criterion: "2.1.1",
      path: "/components/map-chart",
      reference:
        '<div id=c></div><script>const names=["US state: Alabama", "US state: Alaska", "US state: Arizona", "US state: Wyoming"];names.forEach((n,i)=>{const b=document.createElement("span");b.role="img";b.setAttribute("aria-label",n);b.tabIndex=i?-1:0;b.textContent=n;b.style.cssText="display:inline-block;margin:6px;padding:6px";b.onkeydown=e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();c.children[(i+d+names.length)%names.length].focus()};c.append(b)})</script>',
      test: async ({ page, root, same }) => {
        const marks = root.getByRole("img", { name: /: / });
        await marks.first().waitFor();
        const names = await marks.evaluateAll((all) =>
          all.map((mark) => mark.getAttribute("aria-label")),
        );
        const here = () => page.evaluate(() => document.activeElement.getAttribute("aria-label"));
        const keys = [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "Home",
          "End",
          "PageUp",
          "PageDown",
          "Tab",
          "Shift+Tab",
        ];
        const edges = new Map();
        for (const [index, name] of names.entries()) {
          const next = [];
          for (const key of keys) {
            await marks.nth(index).focus();
            await page.keyboard.press(key);
            next.push(await here());
          }
          edges.set(name, next);
        }
        const reach = (from) => {
          const seen = new Set([from]);
          for (const name of seen)
            for (const next of edges.get(name) ?? []) if (edges.has(next)) seen.add(next);
          return seen;
        };
        const start = names.find((name) => !name.includes("Alaska"));
        const seen = reach(start);
        same(
          names.filter((name) => !seen.has(name)),
          [],
          `marks that no keys reach from ${start}`,
        );
      },
    },
  },
  "grid-list-reorder-without-drag": {
    "single clicks move a file down": {
      criterion: "2.5.7",
      path: "/components/grid-list",
      reference:
        '<div role=grid aria-label=Files></div><script>let order=["report.pdf", "photos.zip", "archive.tar", "notes.txt"];let held=null;const g=document.querySelector("[role=grid]");function draw(){g.textContent="";for(const n of order){const r=document.createElement("div");r.role="row";r.style.padding="8px";r.innerHTML="<div role=gridcell></div>";const c=r.firstChild;if(n!=="notes.txt"){const b=document.createElement("button");b.setAttribute("aria-label","Reorder "+n);b.textContent="::";b.onclick=e=>{e.stopPropagation();held=n};c.append(b)}const s=document.createElement("span");s.textContent=n;c.append(s);r.onclick=()=>{if(!held||n==="notes.txt")return;const to=order.indexOf(n);order.splice(order.indexOf(held),1);order.splice(to,0,held);held=null;draw()};g.append(r)}}draw()</script>',
      test: async ({ page, root, same }) => {
        const named = page.getByRole("region", { name: "Reorder a list", exact: true });
        const area = (await named.count()) ? named : root;
        const grid = area.getByRole("grid").nth(0);
        const grips = grid.locator('[aria-label^="Reorder "], [aria-label^="Drag "]');
        await grips.first().waitFor();
        await grips.first().scrollIntoViewIfNeeded();
        await page.waitForTimeout(500);
        const order = () =>
          grips.evaluateAll((all) =>
            all.map((grip) => grip.getAttribute("aria-label").replace(/^(Reorder|Drag) /, "")),
          );
        const move = async (name, target, way) => {
          await grid.locator(`[aria-label="Reorder ${name}"], [aria-label="Drag ${name}"]`).click();
          const step = { name: way };
          const control = page.getByRole("button", step).or(page.getByRole("menuitem", step));
          const near = control.and(page.locator(`[aria-label*="${name}"]`));
          if (await near.count()) await near.first().click();
          else if (await control.count()) await control.first().click();
          else
            await grid
              .getByRole("row")
              .filter({ hasText: target })
              .getByText(target, { exact: true })
              .first()
              .click();
          await page.waitForTimeout(400);
        };
        const start = await order();
        const [first, second] = start;
        await move(first, second, /\b(down|after|below|later)\b/i);
        same(
          (await order()).slice(0, 2),
          [second, first],
          "order after moving the first row down with single clicks",
        );
      },
    },
  },
};
