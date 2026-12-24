import { cleanup } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "../../test/render.js";
import { Preview, PreviewContent, PreviewTrigger } from "./index.js";

const ui = (
  <Preview openDelay={0} closeDelay={20}>
    <PreviewTrigger href="#package">Package</PreviewTrigger>
    <PreviewContent placement="bottom start">
      <p>Headless components</p>
      <a href="#docs">Read the docs</a>
    </PreviewContent>
    <p style={{ marginTop: 200 }}>Elsewhere</p>
  </Preview>
);

const pause = () => new Promise((resolve) => setTimeout(resolve, 120));
const trigger = () => page.getByRole("link", { name: "Package" });
const card = () => document.querySelector<HTMLElement>("[data-comp0='preview-content']")!;

afterEach(() => cleanup());

async function tabTo(name: string) {
  for (let step = 0; step < 4 && document.activeElement?.textContent !== name; step++) {
    await userEvent.tab();
  }
  expect(document.activeElement?.textContent).toBe(name);
}

it("stays while the trigger keeps keyboard focus and the pointer passes over it", async () => {
  render(ui);
  await tabTo("Package");
  await userEvent.hover(trigger());
  await userEvent.hover(page.getByText("Elsewhere"));
  await pause();
  expect(card().hidden).toBe(false);
  await userEvent.keyboard("{Escape}");
  expect(card().hidden).toBe(true);
});

it("stays while the pointer is on the card and the trigger loses focus", async () => {
  render(ui);
  await tabTo("Package");
  await userEvent.click(page.getByText("Headless components"));
  await pause();
  expect(card().hidden).toBe(false);
  await userEvent.hover(page.getByText("Elsewhere"));
  await pause();
  expect(card().hidden).toBe(true);
});

it("stays while focus is inside the card and the pointer leaves it", async () => {
  render(ui);
  await tabTo("Package");
  await tabTo("Read the docs");
  await userEvent.hover(page.getByText("Headless components"));
  await userEvent.hover(page.getByText("Elsewhere"));
  await pause();
  expect(card().hidden).toBe(false);
});

it("is dismissed by Escape while focus is inside the card", async () => {
  render(ui);
  await tabTo("Package");
  await tabTo("Read the docs");
  await userEvent.keyboard("{Escape}");
  await pause();
  expect(card().hidden).toBe(true);
});

it("closes when the pointer leaves after a click on the trigger", async () => {
  render(ui);
  await userEvent.click(trigger());
  await pause();
  expect(card().hidden).toBe(false);
  await userEvent.hover(page.getByText("Elsewhere"));
  await pause();
  expect(card().hidden).toBe(true);
});

it("closes when the pointer leaves after a click on a button in the card", async () => {
  render(
    <Preview openDelay={0} closeDelay={20}>
      <PreviewTrigger href="#package">Package</PreviewTrigger>
      <PreviewContent placement="bottom start">
        <button type="button">Star</button>
      </PreviewContent>
      <p style={{ marginTop: 200 }}>Elsewhere</p>
    </Preview>,
  );
  await userEvent.hover(trigger());
  await userEvent.click(page.getByRole("button", { name: "Star" }));
  await userEvent.hover(page.getByText("Elsewhere"));
  await pause();
  expect(card().hidden).toBe(true);
});

function Tip() {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  return (
    <button type="button" onClick={() => setShown(false)}>
      Dismiss tip
    </button>
  );
}

it("closes when the pointer leaves after the focused button in the card is gone", async () => {
  render(
    <Preview openDelay={0} closeDelay={20}>
      <PreviewTrigger href="#package">Package</PreviewTrigger>
      <PreviewContent placement="bottom start">
        <p>Headless components</p>
        <Tip />
      </PreviewContent>
      <p style={{ marginTop: 200 }}>Elsewhere</p>
    </Preview>,
  );
  await tabTo("Package");
  await tabTo("Dismiss tip");
  await userEvent.keyboard("{Enter}");
  await userEvent.hover(page.getByText("Headless components"));
  await userEvent.hover(page.getByText("Elsewhere"));
  await pause();
  expect(card().hidden).toBe(true);
});

it("closes on blur after a prevented pointer leave", async () => {
  render(
    <Preview openDelay={0} closeDelay={20}>
      <PreviewTrigger href="#package" onPointerLeave={(event) => event.preventDefault()}>
        Package
      </PreviewTrigger>
      <PreviewContent placement="bottom start">
        <p>Headless components</p>
      </PreviewContent>
      <p style={{ marginTop: 200 }}>Elsewhere</p>
    </Preview>,
  );
  await userEvent.hover(trigger());
  await tabTo("Package");
  await userEvent.hover(page.getByText("Elsewhere"));
  await userEvent.tab();
  await pause();
  expect(card().hidden).toBe(true);
});

it("closes when the pointer leaves after the focused trigger was replaced", async () => {
  const version = (key: string) => (
    <Preview openDelay={0} closeDelay={20}>
      <PreviewTrigger key={key} href="#package">
        Package
      </PreviewTrigger>
      <PreviewContent placement="bottom start">
        <p>Headless components</p>
      </PreviewContent>
      <p style={{ marginTop: 200 }}>Elsewhere</p>
    </Preview>
  );
  const { rerender } = render(version("first"));
  await tabTo("Package");
  rerender(version("second"));
  await userEvent.hover(trigger());
  await userEvent.hover(page.getByText("Elsewhere"));
  await pause();
  expect(card().hidden).toBe(true);
});
