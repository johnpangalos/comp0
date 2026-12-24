// What each task must change.
export default {
  "steps-completed-state": {
    "the step left behind says it is completed": {
      criterion: "1.3.1",
      path: "/components/steps",
      reference: `<ol aria-label="Checkout"></ol><button>Back</button><button>Continue</button>
<script>
const titles = ["Shipping", "Payment", "Review"];
let at = 0;
const list = document.querySelector("ol");
const [back, on] = document.querySelectorAll("body > button");
const draw = () => list.replaceChildren(...titles.map((title, index) => {
  const item = document.createElement("li");
  const button = document.createElement("button");
  button.textContent = index < at ? title + ", completed" : title;
  if (index === at) button.setAttribute("aria-current", "step");
  button.onclick = () => { at = index; draw(); };
  item.append(button);
  return item;
}));
back.onclick = () => { at -= 1; draw(); };
on.onclick = () => { at += 1; draw(); };
draw();
</script>`,
      test: async ({ root, need }) => {
        const press = (root, name) => root.getByRole("button", { name, exact: true }).click();
        const saysDone = async (root, title) => {
          const item = root.getByRole("listitem").filter({ hasText: title });
          const tree = await item.ariaSnapshot();
          const described = await item.evaluate((element) =>
            [element, ...element.querySelectorAll("*")]
              .flatMap((node) => [
                node.getAttribute("aria-description") ?? "",
                ...(node.getAttribute("aria-describedby") ?? "")
                  .split(" ")
                  .map((id) => document.getElementById(id)?.textContent ?? ""),
              ])
              .join(" "),
          );
          return /\b(completed?|done|finished)\b/i.test(`${tree} ${described}`);
        };
        await press(root, "Continue");
        need(await saysDone(root, "Shipping"), "Shipping does not say it is completed");
      },
    },
  },
  "recipients-label-name": {
    "the field's name holds its visible label": {
      criterion: "2.5.3",
      path: "/components/autocomplete",
      reference: `<section aria-label="Email recipients">
<label>Recipients <input type="search"></label>
<div role="listbox" aria-label="Matching contacts">
<div role="option" aria-selected="false">Aisha Rahman</div>
<div role="option" aria-selected="false">Diego Santos</div>
</div>
<div role="status"></div>
</section>
<script>
const input = document.querySelector("input");
const options = [...document.querySelectorAll("[role=option]")];
let active = -1;
const add = (option) => {
  document.querySelector("[role=status]").textContent = option.textContent + " added";
  input.value = "";
};
input.onkeydown = (event) => {
  if (event.key === "ArrowDown") active += 1;
  if (event.key === "Enter" && options[active]) add(options[active]);
};
options.forEach((option) => (option.onclick = () => add(option)));
</script>`,
      test: async ({ page, need }) => {
        const example = async (page) => {
          const region = page.getByRole("region", { name: "Email recipients", exact: true });
          await region.scrollIntoViewIfNeeded();
          await page.waitForFunction(
            (element) =>
              location.host === "reference.test" ||
              [...element.querySelectorAll("input")].some((input) =>
                Object.keys(input).some((key) => key.startsWith("__reactFiber$")),
              ),
            await region.elementHandle(),
          );
          return region;
        };
        const area = await example(page);
        need(
          (await area.getByRole("searchbox", { name: /recipients/i }).count()) === 1,
          "the field's name lacks its label Recipients",
        );
      },
    },
  },
  "recipient-added-status": {
    "adding Aisha with the keyboard is announced": {
      criterion: "4.1.3",
      path: "/components/autocomplete",
      reference: `<section aria-label="Email recipients">
<label>Recipients <input type="search"></label>
<div role="listbox" aria-label="Matching contacts">
<div role="option" aria-selected="false">Aisha Rahman</div>
<div role="option" aria-selected="false">Diego Santos</div>
</div>
<div role="status"></div>
</section>
<script>
const input = document.querySelector("input");
const options = [...document.querySelectorAll("[role=option]")];
let active = -1;
const add = (option) => {
  document.querySelector("[role=status]").textContent = option.textContent + " added";
  input.value = "";
};
input.onkeydown = (event) => {
  if (event.key === "ArrowDown") active += 1;
  if (event.key === "Enter" && options[active]) add(options[active]);
};
options.forEach((option) => (option.onclick = () => add(option)));
</script>`,
      test: async ({ page, reader, need }) => {
        const example = async (page) => {
          const region = page.getByRole("region", { name: "Email recipients", exact: true });
          await region.scrollIntoViewIfNeeded();
          await page.waitForFunction(
            (element) =>
              location.host === "reference.test" ||
              [...element.querySelectorAll("input")].some((input) =>
                Object.keys(input).some((key) => key.startsWith("__reactFiber$")),
              ),
            await region.elementHandle(),
          );
          return region;
        };
        const area = await example(page);
        const field = area.getByRole("searchbox");
        const say = await reader(area);
        await field.click();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
        const log = await say.log();
        need(
          log.some((phrase) => /^(polite|assertive):/.test(phrase) && phrase.includes("Aisha")),
          "adding Aisha is not announced",
        );
      },
    },
  },
  "live-selection-told": {
    "Maya and the selected words are told together": {
      criterion: "1.3.1",
      path: "/components/live-cursors",
      reference: `<section aria-label="Shared page">
<p tabindex="-1">We sailed from the harbour at six, just as the wind turned west. By the time the lighthouse came on, the whole bay was the colour of copper.</p>
<p>Maya selected: the lighthouse came on</p>
<button>Go to Maya</button>
</section>`,
      test: async ({ reader, need }) => {
        const reading = async (reader) => {
          const say = await reader();
          for (let step = 0; step < 20; step++) await say.next();
          return (await say.log()).join(" | ");
        };
        const tied = (heard) =>
          /Maya[^.]{0,60}the lighthouse came on|the lighthouse came on[^.]{0,30}Maya/i.test(heard);
        need(tied(await reading(reader)), "nothing tells which words Maya selected");
      },
    },
  },
};
