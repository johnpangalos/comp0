// Cases for the speech area: what assistive technology is told.
export default {
  "autocomplete-no-results": {
    "the autocomplete says that nothing matches": {
      criterion: "4.1.3",
      path: "/components/autocomplete",
      reference:
        '<label>Destination <input type="search"></label><p role="status"></p><script>document.querySelector("input").oninput = (e) => { document.querySelector("p").textContent = e.target.value.includes("zz") ? "No matches" : ""; };</script>',
      test: async ({ page, need, reader }) => {
        const input = page.getByRole("searchbox", { name: "Destination" }).first();
        const say = await reader(page.locator("body"));
        await input.click();
        await input.press("End");
        const none =
          /\bno\b[^,.]{0,30}\b(match|matches|result|results|option|options|destinations?|suggestions?|cit(y|ies)|frameworks?|teammates?|people|commands?|recipients?|contacts?)\b|nothing (found|matches)|\b0 (match|result|option|suggestion)/i;
        const heard = async (from) => {
          for (let turn = 0; turn < 15; turn++) {
            if ((await say.log()).slice(from).some((phrase) => none.test(phrase))) return true;
            await page.waitForTimeout(200);
          }
          return false;
        };
        let from = (await say.log()).length;
        await input.pressSequentially("zz");
        need(await heard(from), "nothing says that no option matches");
      },
    },
    "the combobox says that nothing matches": {
      criterion: "4.1.3",
      path: "/components/combobox",
      reference:
        '<label>City <input type="search"></label><p role="status"></p><script>document.querySelector("input").oninput = (e) => { document.querySelector("p").textContent = e.target.value.includes("zz") ? "No matches" : ""; };</script>',
      test: async ({ page, need, reader }) => {
        const input = page.getByLabel("City", { exact: true }).first();
        const say = await reader(page.locator("body"));
        await input.click();
        await input.press("End");
        const none =
          /\bno\b[^,.]{0,30}\b(match|matches|result|results|option|options|destinations?|suggestions?|cit(y|ies)|frameworks?|teammates?|people|commands?|recipients?|contacts?)\b|nothing (found|matches)|\b0 (match|result|option|suggestion)/i;
        const heard = async (from) => {
          for (let turn = 0; turn < 15; turn++) {
            if ((await say.log()).slice(from).some((phrase) => none.test(phrase))) return true;
            await page.waitForTimeout(200);
          }
          return false;
        };
        let from = (await say.log()).length;
        await input.pressSequentially("zz");
        need(await heard(from), "nothing says that no option matches");
      },
    },
  },
  "example-result-messages": {
    "the pin input says that the code is being checked": {
      criterion: "4.1.3",
      path: "/components/pin-input",
      reference:
        '<input aria-label="Digit 1" maxlength="1" size="1"><input aria-label="Digit 2" maxlength="1" size="1"><input aria-label="Digit 3" maxlength="1" size="1"><input aria-label="Digit 4" maxlength="1" size="1"><input aria-label="Digit 5" maxlength="1" size="1"><input aria-label="Digit 6" maxlength="1" size="1"><p role="status">Enter the code.</p><script>const boxes = [...document.querySelectorAll("input")]; boxes.forEach((box, i) => { box.oninput = () => { if (box.value) boxes[i + 1]?.focus(); const code = boxes.map((b) => b.value).join(""); document.querySelector("p").textContent = code.length === 6 ? "Checking " + code + "…" : "Enter the code."; }; });</script>',
      test: async ({ page, root, need, reader }) => {
        const say = await reader(page.locator("body"));
        const heard = async (pattern, from) => {
          for (let turn = 0; turn < 15; turn++) {
            if ((await say.log()).slice(from).some((phrase) => pattern.test(phrase))) return true;
            await page.waitForTimeout(200);
          }
          return false;
        };
        let from = 0;
        await root.getByRole("textbox", { name: "Digit 1" }).click();
        await page.keyboard.type("123456");
        need(await heard(/checking 123456/i, from), "Checking the code is shown but not told");
      },
    },
    "the file trigger says which file was chosen": {
      criterion: "4.1.3",
      path: "/components/file-trigger",
      reference:
        '<input type="file" aria-label="Choose a file"><p role="status">No file selected</p><script>document.querySelector("input").onchange = (e) => { document.querySelector("p").textContent = e.target.files[0].name; };</script>',
      test: async ({ page, root, need, reader }) => {
        const say = await reader(page.locator("body"));
        const heard = async (pattern, from) => {
          for (let turn = 0; turn < 15; turn++) {
            if ((await say.log()).slice(from).some((phrase) => pattern.test(phrase))) return true;
            await page.waitForTimeout(200);
          }
          return false;
        };
        let from = 0;
        await root
          .locator('input[type="file"]')
          .first()
          .setInputFiles({ name: "ticket.png", mimeType: "image/png", buffer: Buffer.from("x") });
        need(await heard(/ticket\.png/, from), "the chosen file is shown but not told");
      },
    },
    "the map says the new zoom": {
      criterion: "4.1.3",
      path: "/components/map",
      reference:
        '<button>Zoom in</button><button>Zoom out</button><p role="status">Zoom 100%</p><script>let z = 100; document.querySelectorAll("button").forEach((b) => { b.onclick = () => { z += b.textContent === "Zoom in" ? 20 : -20; document.querySelector("p").textContent = "Zoom " + z + "%"; }; });</script>',
      test: async ({ page, root, need, reader }) => {
        const say = await reader(page.locator("body"));
        const heard = async (pattern, from) => {
          for (let turn = 0; turn < 15; turn++) {
            if ((await say.log()).slice(from).some((phrase) => pattern.test(phrase))) return true;
            await page.waitForTimeout(200);
          }
          return false;
        };
        let from = 0;
        await root.getByRole("button", { name: "Zoom in" }).click();
        need(await heard(/\d+\s?%/, from), "the new zoom is shown but not told");
      },
    },
  },
  "select-required-error": {
    "an empty required select says why it is refused": {
      criterion: "3.3.1",
      path: "/components/select",
      reference:
        '<form novalidate><label for="s">Shirt size</label><select id="s"><option value="">Pick one</option><option value="s">Small</option><option value="m">Medium</option></select><p id="e"></p><button>Add to bag</button></form><script>const s = document.querySelector("#s"); const e = document.querySelector("#e"); document.querySelector("form").onsubmit = (event) => { event.preventDefault(); if (s.value) return; e.textContent = "Choose a shirt size first"; s.setAttribute("aria-invalid", "true"); s.setAttribute("aria-describedby", "e"); s.focus(); }; s.onchange = () => { e.textContent = ""; s.removeAttribute("aria-invalid"); s.removeAttribute("aria-describedby"); };</script>',
      test: async ({ page, need, reader }) => {
        const button = page.getByRole("button", { name: "Add to bag" });
        need(await button.count(), "no required select that can be submitted empty (Add to bag)");
        const message = page
          .getByText(/(choose|select|pick)[^.]*shirt size/i)
          .and(page.locator(":not(pre, pre *)")) // not the example's source code
          .filter({ visible: true });
        need((await message.count()) === 0, "the error shows before anything was submitted");
        const say = await reader(page.locator("body"));
        const submit = async () => {
          await button.focus();
          const from = (await say.log()).length;
          await page.keyboard.press("Enter");
          await page.waitForTimeout(500);
          return (await say.log()).slice(from).join(" / ");
        };
        const heard = await submit();
        need(await message.count(), "an empty required select is refused without a visible reason");
        need(
          /(choose|select|pick)[^/]*shirt size/i.test(heard),
          "the reason is not told: " + heard,
        );
      },
    },
  },
  "calendar-selected-day": {
    "the selected day of the calendar is told as selected": {
      criterion: "4.1.2",
      path: "/components/calendar",
      reference:
        '<button id="n">Next month</button><table role="grid" aria-label="Days"><tr><td role="gridcell"><button aria-label="July 14, selected">a</button></td><td role="gridcell"><button tabindex="-1" aria-label="July 15">b</button></td></tr></table><script>const days = [...document.querySelectorAll("td button")]; document.querySelector("table").onkeydown = (e) => { const i = days.indexOf(document.activeElement); const next = days[i + (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0)]; if (next && next !== days[i]) next.focus(); }; document.querySelector("table").onclick = (e) => { for (const d of days) { const name = d.getAttribute("aria-label").replace(", selected", ""); d.setAttribute("aria-label", d === e.target ? name + ", selected" : name); } };</script>',
      test: async ({ page, root, need, reader }) => {
        const say = await reader(page.locator("body"));
        await root.getByRole("button", { name: "Next month" }).focus();
        await page.keyboard.press("Tab");
        await page.waitForTimeout(500);
        const selected = /(?<!not )\bselected\b/i;
        const first = await say.last();
        need(selected.test(first), "the selected one is not told as selected: " + first);
      },
    },
    "the selected month of the month picker is told as selected": {
      criterion: "4.1.2",
      path: "/components/month-picker",
      reference:
        '<button id="t">Billing month</button><div id="p" hidden><button id="n">Previous</button><table role="grid" aria-label="Days"><tr><td role="gridcell"><button aria-label="July 14, selected">a</button></td><td role="gridcell"><button tabindex="-1" aria-label="July 15">b</button></td></tr></table><script>const days = [...document.querySelectorAll("td button")]; document.querySelector("table").onkeydown = (e) => { const i = days.indexOf(document.activeElement); const next = days[i + (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0)]; if (next && next !== days[i]) next.focus(); }; document.querySelector("table").onclick = (e) => { for (const d of days) { const name = d.getAttribute("aria-label").replace(", selected", ""); d.setAttribute("aria-label", d === e.target ? name + ", selected" : name); } };</script></div><script>document.querySelector("#t").onclick = () => { document.querySelector("#p").hidden = false; document.querySelector("#p td button").focus(); };</script>',
      test: async ({ page, root, need, reader }) => {
        const say = await reader(page.locator("body"));
        await root
          .getByRole("button", { name: /^Billing month/ })
          .first()
          .press("Enter");
        await page.waitForTimeout(500);
        const selected = /(?<!not )\bselected\b/i;
        const first = await say.last();
        need(selected.test(first), "the selected one is not told as selected: " + first);
      },
    },
  },
};
