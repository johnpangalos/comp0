import { expect, it } from "vitest";
import {
  Comparison,
  ComparisonBody,
  ComparisonFeature,
  ComparisonHeader,
  ComparisonOption,
  ComparisonRow,
  ComparisonValue,
  FloatingPanel,
  FloatingPanelGroup,
  FloatingPanelSurface,
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuPanel,
  NavigationMenuTrigger,
  RangeCalendar,
  RangeCalendarCell,
  RangeCalendarGrid,
  Toast,
  ToastProvider,
  ToastRegion,
  useToast,
} from "../src/index.js";
import { median, mountMeasured, report, type Row } from "./measure.js";

function Notify() {
  const { notify } = useToast();
  return <button onClick={() => notify("Saved", { timeout: null })}>Notify</button>;
}

function sample(size: number) {
  const values = Array.from({ length: size }, (_, i) => "item-" + i);

  const toasts = mountMeasured();
  toasts.render(
    <ToastProvider>
      <Notify />
      <ToastRegion>{(toast) => <Toast toast={toast} />}</ToastRegion>
    </ToastProvider>,
  );
  const notify = toasts.container.querySelector("button")!;
  toasts.measure(() => values.forEach(() => notify.click()));
  const addToast = toasts.measure(() => notify.click());
  expect(toasts.container.querySelectorAll('[role="status"]')).toHaveLength(size + 1);
  toasts.unmount();

  const menu = mountMeasured();
  menu.render(
    <NavigationMenu aria-label="Main">
      <NavigationMenuList>
        {values.map((value) => (
          <NavigationMenuItem key={value} value={value}>
            <NavigationMenuTrigger>{value}</NavigationMenuTrigger>
            <NavigationMenuPanel>{value}</NavigationMenuPanel>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>,
  );
  const triggers = menu.container.querySelectorAll("button");
  menu.measure(() => triggers[0]!.click());
  const switchItem = menu.measure(() => triggers[1]!.click());
  expect(triggers[1]!.getAttribute("aria-expanded")).toBe("true");
  menu.unmount();

  const comparison = mountMeasured();
  const compare = comparison.render(
    <Comparison aria-label="Plans">
      <ComparisonHeader>
        <tr>
          <th>Feature</th>
          <ComparisonOption value="free">Free</ComparisonOption>
          <ComparisonOption value="team">Team</ComparisonOption>
        </tr>
      </ComparisonHeader>
      <ComparisonBody>
        {values.map((value) => (
          <ComparisonRow key={value}>
            <ComparisonFeature>{value}</ComparisonFeature>
            <ComparisonValue option="free">No</ComparisonValue>
            <ComparisonValue option="team">Yes</ComparisonValue>
          </ComparisonRow>
        ))}
      </ComparisonBody>
    </Comparison>,
  );
  expect(comparison.container.querySelectorAll("tr[data-differs]")).toHaveLength(size);
  comparison.unmount();

  const panels = mountMeasured();
  const openPanels = panels.render(
    <FloatingPanelGroup as="div">
      {values.slice(0, size / 10).map((value) => (
        <FloatingPanel defaultOpen key={value}>
          <FloatingPanelSurface aria-label={value} />
        </FloatingPanel>
      ))}
    </FloatingPanelGroup>,
  );
  expect(document.activeElement?.getAttribute("aria-label")).toBe(values[size / 10 - 1]);
  panels.unmount();

  const calendar = mountMeasured();
  calendar.render(
    <RangeCalendar defaultValue={["2026-05-05", ""]}>
      <RangeCalendarGrid>{(cell) => <RangeCalendarCell date={cell.iso} />}</RangeCalendarGrid>
    </RangeCalendar>,
  );
  const days = calendar.container.querySelectorAll("td button");
  const previewDay = calendar.measure(() =>
    days[20]!.dispatchEvent(new PointerEvent("pointerover", { bubbles: true })),
  );
  expect(calendar.container.querySelectorAll("td[data-range-preview]").length).toBeGreaterThan(1);
  calendar.unmount();

  return { addToast, switchItem, compare, openPanels, previewDay };
}

it("measures single updates and opening panels together", { timeout: 120_000 }, () => {
  const rows: Row[] = [];
  for (const size of [100, 500]) {
    const warmup = sample(size);
    const samples = Array.from({ length: 5 }, () => sample(size));
    for (const scenario of Object.keys(warmup) as (keyof typeof warmup)[]) {
      rows.push({ scenario, size, ...median(samples.map((result) => result[scenario])) });
    }
  }
  report("Toast, NavigationMenu, Comparison, a tenth as many FloatingPanels, one month", rows);
});
