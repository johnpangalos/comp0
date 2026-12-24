// Round 2, speech.

export default {
  "site-search-no-results": {
    "an empty site search is announced": {
      criterion: "4.1.3",
      path: "/components/select",
      reference:
        '<meta charset=utf-8><button type="button" id="o">Search docs</button><dialog aria-label="Search"><input aria-label="Search docs" role="combobox" aria-expanded="false" aria-controls="l"><ul id="l" role="listbox" aria-label="Results"></ul><p role="status"></p></dialog><script>const d=document.querySelector("dialog"),i=d.querySelector("input"),s=d.querySelector("p");o.onclick=()=>{i.value="";s.textContent="";d.showModal();i.focus()};i.oninput=()=>{s.textContent="select".includes(i.value.toLowerCase())?"":"No results"}</script>',
      test: async ({ page, need, reader }) => {
        const listen = async ({ page, reader }) => reader(page.locator("body"));
        const heard = async (say, pattern) =>
          (await say.log()).filter((p) => pattern.test(p)).length;
        const empty = /^(polite|assertive): .*\b(no|nothing|0)\b.*(result|match|page|found)/i;
        const openSearch = async (page) => {
          await page.getByRole("button", { name: "Search docs" }).press("Enter");
          await page.getByRole("combobox", { name: "Search docs" }).waitFor();
        };
        const say = await listen({ page, reader });
        await openSearch(page);
        await page.keyboard.type("zzzz");
        need((await heard(say, empty)) > 0, "nothing announces that the search found nothing");
      },
    },
  },
  "search-field-status": {
    "a started search is announced": {
      criterion: "4.1.3",
      path: "/components/search-field",
      reference:
        '<meta charset=utf-8><main><form><label>Search <input type="search" id="q"></label></form><p role="status"></p></main><script>const s=document.querySelector("[role=status]");document.querySelector("form").onsubmit=e=>{e.preventDefault();s.textContent="Searching for \u201c"+q.value+"\u201d"};q.oninput=()=>{if(!q.value)s.textContent=""}</script>',
      test: async ({ page, root, need, reader }) => {
        const listen = async ({ page, reader }) => reader(page.locator("body"));
        const heard = async (say, pattern) =>
          (await say.log()).filter((p) => pattern.test(p)).length;
        const search = async (page, root, query) => {
          const box = root.getByRole("searchbox", { name: "Search" });
          await box.fill(query);
          await box.press("Enter");
        };
        const status = (word) => new RegExp(`^(polite|assertive): .*${word}`, "i");
        const say = await listen({ page, reader });
        await search(page, root, "otters");
        need((await heard(say, status("otters"))) > 0, "nothing announces the search that started");
      },
    },
  },
  "editable-view-purpose": {
    "the resting title says it can be edited": {
      criterion: "2.4.6",
      path: "/components/editable",
      reference:
        '<meta charset=utf-8><div><button type="button" id="v"><span id="t">Untitled document</span> <span style="position:absolute;clip-path:inset(50%)">(edit title)</span></button><input id="f" aria-label="Document title" hidden></div><script>let value="Untitled document";const show=()=>{f.hidden=true;v.hidden=false;t.textContent=value||"Untitled document";v.focus()};v.onclick=()=>{v.hidden=true;f.hidden=false;f.value=value;f.focus();f.select()};f.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();value=f.value;show()}if(e.key==="Escape")show()}</script>',
      test: async ({ page, root, need, reader }) => {
        const listen = async ({ page, reader }) => reader(page.locator("body"));
        const spoken = async (say, locator) => {
          await locator.blur();
          await locator.focus();
          return say.last();
        };
        const editWords = /\b(edit|rename|change)/i;
        const say = await listen({ page, reader });
        const phrase = await spoken(say, root.getByRole("button").first());
        need(/untitled document/i.test(phrase), `the value is not spoken: ${phrase}`);
        need(editWords.test(phrase), `nothing tells that it edits: ${phrase}`);
      },
    },
  },
  "calendar-selected-day": {
    "the focused selected day is told as selected": {
      criterion: "4.1.2",
      path: "/components/calendar",
      reference:
        '<meta charset=utf-8><div id="g" role="grid" aria-label="Dates"><div role="row"><span role="gridcell"><button type="button" tabindex="-1" aria-pressed="false" aria-label="Monday, July 13, 2026">0</button></span><span role="gridcell"><button type="button" tabindex="0" aria-pressed="true" aria-label="Tuesday, July 14, 2026">1</button></span><span role="gridcell"><button type="button" tabindex="-1" aria-pressed="false" aria-label="Wednesday, July 15, 2026">2</button></span></div></div><script>const b=[...g.querySelectorAll("button")];b.forEach((x,i)=>{x.onkeydown=e=>{const n=b[i+(e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0)];if(n&&n!==x){e.preventDefault();n.focus()}};x.onclick=()=>{b.forEach(y=>y.setAttribute("aria-pressed",String(y===x)));}})</script>',
      test: async ({ page, need, reader }) => {
        const listen = async ({ page, reader }) => reader(page.locator("body"));
        const spoken = async (say, locator) => {
          await locator.blur();
          await locator.focus();
          return say.last();
        };
        const chosen = (phrase) => /(?<!not )\b(selected|pressed)\b/i.test(phrase);
        const say = await listen({ page, reader });
        const day = page.getByRole("button", { name: "Tuesday, July 14, 2026", exact: true });
        await day.waitFor();
        need(chosen(await spoken(say, day)), "the selected one is not told as selected");
      },
    },
    "a selected month in its popup is told as selected": {
      criterion: "4.1.2",
      path: "/components/month-picker",
      reference:
        '<meta charset=utf-8><button type="button" id="o">Choose month</button><div id="g" role="grid" aria-label="Dates" hidden><div role="row"><span role="gridcell"><button type="button" tabindex="-1" aria-pressed="false" aria-label="June 2026">0</button></span><span role="gridcell"><button type="button" tabindex="0" aria-pressed="true" aria-label="July 2026">1</button></span><span role="gridcell"><button type="button" tabindex="-1" aria-pressed="false" aria-label="August 2026">2</button></span></div></div><script>const b=[...g.querySelectorAll("button")];o.onclick=()=>{g.hidden=false;g.querySelector("[aria-pressed=true]").focus()};b.forEach((x,i)=>{x.onkeydown=e=>{const n=b[i+(e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0)];if(n&&n!==x){e.preventDefault();n.focus()}};x.onclick=()=>{b.forEach(y=>y.setAttribute("aria-pressed",String(y===x)));g.hidden=true;o.focus();}})</script>',
      test: async ({ page, root, need, reader }) => {
        const listen = async ({ page, reader }) => reader(page.locator("body"));
        const spoken = async (say, locator) => {
          await locator.blur();
          await locator.focus();
          return say.last();
        };
        const chosen = (phrase) => /(?<!not )\b(selected|pressed)\b/i.test(phrase);
        const say = await listen({ page, reader });
        await root
          .getByRole("button", { name: /choose|month/i })
          .first()
          .press("Enter");
        const day = page.getByRole("button", { name: "July 2026", exact: true });
        await day.waitFor();
        need(chosen(await spoken(say, day)), "the selected one is not told as selected");
      },
    },
  },
};
