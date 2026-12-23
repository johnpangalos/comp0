import { act, Suspense, use, type ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToPipeableStream } from "react-dom/server";
import { Writable } from "node:stream";
import { afterEach, expect, it, vi } from "vitest";
import { allowConsole } from "../test/console-guard.js";
import {
  Combobox,
  ComboboxInput,
  ComboboxOption,
  ComboboxPopover,
  Select,
  SelectOption,
  SelectPopover,
  SelectTrigger,
  SelectValue,
} from "./index.js";

afterEach(() => {
  document.body.replaceChildren();
});

/** Server HTML for `ui` where whatever `data` holds arrives only after the first pass. */
function stream(ui: ReactElement, open: () => void) {
  let html = "";
  return new Promise<string>((done, fail) => {
    const sink = new Writable({
      write(chunk, _encoding, callback) {
        html += String(chunk);
        callback();
      },
      final(callback) {
        callback();
        done(html);
      },
    });
    const pipeable = renderToPipeableStream(ui, {
      onAllReady() {
        pipeable.pipe(sink);
      },
      onError: fail,
    });
    setTimeout(open, 0);
  });
}

async function hydrateStreamed(build: (data: Promise<string>) => ReactElement) {
  // The server and client renderers share context objects in this one realm, which React's
  // development build reports; a browser only ever runs the client renderer.
  allowConsole(/multiple renderers concurrently rendering the same context provider/);
  let open!: (name: string) => void;
  const late = new Promise<string>((resolve) => {
    open = resolve;
  });
  const container = document.createElement("div");
  document.body.append(container);
  container.innerHTML = await stream(build(late), () => open("Pro"));
  const html = container.cloneNode(true) as HTMLElement;
  const onRecoverableError = vi.fn();
  let root!: ReturnType<typeof hydrateRoot>;
  // The browser already has the data, so it knows the label the server did not.
  await act(async () => {
    root = hydrateRoot(container, build(late), { onRecoverableError });
  });
  expect(onRecoverableError).not.toHaveBeenCalled();
  return { container, html, root };
}

it("shows the label of a select option that the server reached too late", async () => {
  function Late({ data }: { data: Promise<string> }) {
    return <SelectOption value="pro">{use(data)}</SelectOption>;
  }
  const { container, html, root } = await hydrateStreamed((data) => (
    <Select defaultValue="pro">
      <SelectTrigger aria-label="Plan">
        <SelectValue placeholder="Choose" />
      </SelectTrigger>
      <SelectPopover>
        <Suspense fallback={null}>
          <Late data={data} />
        </Suspense>
      </SelectPopover>
    </Select>
  ));
  expect(html.querySelector("[data-comp0='select-value']")!.textContent).toBe("Choose");
  const value = container.querySelector("[data-comp0='select-value']")!;
  expect(value.textContent).toBe("Pro");
  expect(value.hasAttribute("data-placeholder")).toBe(false);
  act(() => root.unmount());
});

it("shows the label of a combobox option that the server reached too late", async () => {
  function Late({ data }: { data: Promise<string> }) {
    return <ComboboxOption value="pro">{use(data)}</ComboboxOption>;
  }
  const { container, html, root } = await hydrateStreamed((data) => (
    <Combobox defaultValue="pro">
      <ComboboxInput aria-label="Plan" />
      <ComboboxPopover>
        <Suspense fallback={null}>
          <Late data={data} />
        </Suspense>
      </ComboboxPopover>
    </Combobox>
  ));
  expect(html.querySelector("[role='combobox']")!.getAttribute("value")).toBe("pro");
  const input = container.querySelector<HTMLInputElement>("[role='combobox']")!;
  expect(input.value).toBe("Pro");
  expect(input.getAttribute("data-value")).toBe("Pro");
  act(() => root.unmount());
});

it("keeps a select label the server knew while the client has not reached the option", async () => {
  function Wrapped() {
    return <SelectOption value="pro">Pro</SelectOption>;
  }
  const { container, html, root } = await hydrateStreamed(() => (
    <Select defaultValue="pro">
      <SelectTrigger aria-label="Plan">
        <SelectValue placeholder="Choose" />
      </SelectTrigger>
      <SelectPopover>
        <Suspense fallback={null}>
          <Wrapped />
        </Suspense>
        <SelectOption value="basic">Basic</SelectOption>
      </SelectPopover>
    </Select>
  ));
  expect(html.querySelector("[data-comp0='select-value']")!.textContent).toBe("Pro");
  const value = container.querySelector("[data-comp0='select-value']")!;
  expect(value.textContent).toBe("Pro");
  expect(value.hasAttribute("data-placeholder")).toBe(false);
  await act(async () => container.querySelector<HTMLElement>("[data-value='basic']")!.click());
  expect(value.textContent).toBe("Basic");
  act(() => root.unmount());
});

it("keeps a combobox label the server knew while the client has not reached the option", async () => {
  function Wrapped() {
    return <ComboboxOption value="pro">Pro</ComboboxOption>;
  }
  const { container, html, root } = await hydrateStreamed(() => (
    <Combobox defaultValue="pro">
      <ComboboxInput aria-label="Plan" />
      <ComboboxPopover>
        <Suspense fallback={null}>
          <Wrapped />
        </Suspense>
      </ComboboxPopover>
    </Combobox>
  ));
  expect(html.querySelector("[role='combobox']")!.getAttribute("value")).toBe("Pro");
  const input = container.querySelector<HTMLInputElement>("[role='combobox']")!;
  expect(input.value).toBe("Pro");
  expect(input.getAttribute("data-value")).toBe("Pro");
  act(() => root.unmount());
});
