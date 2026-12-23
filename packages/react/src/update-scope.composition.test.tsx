import { act, type ComponentProps } from "react";
import { describe, expect, it } from "vitest";
import { render, setup } from "../test/render.js";
import {
  Calendar,
  CalendarCell,
  CalendarGrid,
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
} from "./index.js";

/** Records which elements render, named by an attribute the part passes down. */
function renderLog(attribute: "data-value" | "data-name") {
  const names = new Set<string>();
  return {
    record(props: object) {
      names.add(String((props as Record<string, unknown>)[attribute]));
    },
    take() {
      const taken = [...names].sort();
      names.clear();
      return taken;
    },
  };
}

describe("parts that change", () => {
  it("renders only the new toast, and no useToast caller, when a toast is added", async () => {
    const toasts = renderLog("data-name");
    let callers = 0;
    function LoggedToast(props: ComponentProps<"div">) {
      toasts.record(props);
      return <div {...props} />;
    }
    function Notify() {
      callers += 1;
      const { notify } = useToast();
      return <button onClick={() => notify("Saved", { timeout: null })}>Save</button>;
    }
    const { getByRole, getAllByRole, user } = setup(
      <ToastProvider>
        <Notify />
        <ToastRegion>
          {(toast) => <Toast as={LoggedToast} data-name={toast.id} toast={toast} />}
        </ToastRegion>
      </ToastProvider>,
    );
    const save = getByRole("button", { name: "Save" });
    await user.click(save);
    await user.click(save);
    toasts.take();
    callers = 0;

    await user.click(save);

    expect(getAllByRole("status")).toHaveLength(3);
    expect(toasts.take()).toHaveLength(1);
    expect(callers).toBe(0);
  });

  it("renders only the opened and closed navigation triggers", async () => {
    const triggers = renderLog("data-name");
    function LoggedTrigger(props: ComponentProps<"button">) {
      triggers.record(props);
      return <button {...props} />;
    }
    const { getByRole, user } = setup(
      <NavigationMenu aria-label="Main">
        <NavigationMenuList>
          {["docs", "guides", "pricing", "support"].map((name) => (
            <NavigationMenuItem key={name} value={name}>
              <NavigationMenuTrigger as={LoggedTrigger} data-name={name}>
                {name}
              </NavigationMenuTrigger>
              <NavigationMenuPanel>{name} links</NavigationMenuPanel>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
      </NavigationMenu>,
    );
    await user.click(getByRole("button", { name: "docs" }));
    triggers.take();

    await user.click(getByRole("button", { name: "pricing" }));

    expect(triggers.take()).toEqual(["docs", "pricing"]);
  });

  it("renders only the old and new day when a date is picked", async () => {
    const days = renderLog("data-value");
    function LoggedDay(props: ComponentProps<"td">) {
      days.record(props);
      return <td {...props} />;
    }
    const { getByRole, user } = setup(
      <Calendar defaultValue="2026-05-05" locale="en-US">
        <CalendarGrid aria-label="May">
          {(cell) => <CalendarCell as={LoggedDay} date={cell.iso} />}
        </CalendarGrid>
      </Calendar>,
    );
    days.take();

    await user.click(getByRole("button", { name: /May 20, 2026/ }));

    expect(days.take()).toEqual(["2026-05-05", "2026-05-20"]);
  });

  it("renders only the days a range preview gains", async () => {
    const days = renderLog("data-value");
    function LoggedDay(props: ComponentProps<"td">) {
      days.record(props);
      return <td {...props} />;
    }
    const { getByRole, user } = setup(
      <RangeCalendar defaultValue={["2026-05-05", ""]} locale="en-US">
        <RangeCalendarGrid aria-label="May">
          {(cell) => <RangeCalendarCell as={LoggedDay} date={cell.iso} />}
        </RangeCalendarGrid>
      </RangeCalendar>,
    );
    days.take();

    await user.hover(getByRole("button", { name: /May 7, 2026/ }));

    expect(days.take()).toEqual(["2026-05-05", "2026-05-06", "2026-05-07"]);
  });

  it("focuses only the front panel when several open together", () => {
    const focused: string[] = [];
    const panels = (open: boolean) => (
      <FloatingPanelGroup>
        {["layers", "history", "styles"].map((name) => (
          <FloatingPanel key={name} open={open}>
            <FloatingPanelSurface
              aria-label={name}
              portal={false}
              onFocus={() => focused.push(name)}
            />
          </FloatingPanel>
        ))}
      </FloatingPanelGroup>
    );
    const { getByRole, rerender } = render(panels(true));
    const front = getByRole("dialog", { name: "styles" });
    expect(focused).toEqual(["styles"]);
    expect(document.activeElement).toBe(front);
    expect(front.hasAttribute("data-active")).toBe(true);

    rerender(panels(false));
    act(() => front.blur());
    focused.length = 0;
    rerender(panels(true));

    expect(focused).toEqual(["styles"]);
    expect(document.activeElement).toBe(front);
  });
});
