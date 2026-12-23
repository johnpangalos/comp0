import { act, useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { expectNoAxeViolations } from "../../test/axe.js";
import { cleanupRoots, render } from "../../test/render.js";
import { Message, Messages, MessagesFollow, MessagesLatest, MessagesViewport } from "../index.js";

const controls = { add: () => {}, grow: () => {} };

type FixtureProps = { list?: string };

function Fixture({ list = "a" }: FixtureProps) {
  const [messages, setMessages] = useState(() => Array.from({ length: 12 }, (_, i) => `Note ${i}`));
  const [extra, setExtra] = useState(0);
  useEffect(() => {
    controls.add = () => act(() => setMessages((all) => [...all, "New"]));
    controls.grow = () => act(() => setExtra((lines) => lines + 10));
  }, []);
  return (
    <MessagesFollow>
      <MessagesViewport
        aria-label="Conversation"
        data-testid="viewport"
        style={{ height: 200, overflowY: "auto" }}
      >
        <Messages aria-label="Messages">
          {messages.map((text, index) => (
            <Message key={`${list}-${index}`} style={{ minHeight: 40 }}>
              {text} {index === 0 && <button type="button">Copy first</button>}
              {index === messages.length - 1 && <div style={{ height: extra * 20 }} />}
            </Message>
          ))}
        </Messages>
      </MessagesViewport>
      <MessagesLatest>{(unseen) => `Latest, ${unseen} new`}</MessagesLatest>
    </MessagesFollow>
  );
}

const viewport = () => document.querySelector<HTMLElement>("[data-testid=viewport]")!;
const gap = () => viewport().scrollHeight - viewport().clientHeight - viewport().scrollTop;
const settled = () =>
  act(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });

describe("messages viewport", () => {
  afterEach(cleanupRoots);

  it("starts at the newest message and follows growing content", async () => {
    render(<Fixture />);
    await settled();
    expect(gap()).toBeLessThan(2);
    for (let step = 0; step < 5; step += 1) controls.grow();
    await settled();
    expect(gap()).toBeLessThan(2);
    controls.add();
    await settled();
    expect(gap()).toBeLessThan(2);
    expect(viewport().hasAttribute("data-following")).toBe(true);
  });

  it("stays put once the reader scrolls up, counts what arrives, and comes back", async () => {
    const { container } = render(<Fixture />);
    await settled();
    act(() => viewport().focus());
    await userEvent.keyboard("{Home}");
    await expect.poll(() => viewport().scrollTop).toBe(0);
    await settled();
    controls.add();
    controls.add();
    await settled();
    expect(viewport().scrollTop).toBe(0);
    const latest = page.getByRole("button", { name: "Latest, 2 new" });
    await expect.element(latest).toBeVisible();
    await expectNoAxeViolations(container);

    await latest.click();
    await settled();
    expect(gap()).toBeLessThan(2);
    expect(document.activeElement).toBe(viewport());
    await expect.element(latest).not.toBeInTheDocument();
  });

  it("follows again when the reader returns to the end", async () => {
    render(<Fixture />);
    await settled();
    act(() => viewport().focus());
    await userEvent.keyboard("{Home}");
    await expect.poll(() => viewport().hasAttribute("data-following")).toBe(false);
    await userEvent.keyboard("{End}");
    await expect.poll(() => viewport().hasAttribute("data-following")).toBe(true);
  });

  it("lets go when text is selected or an older message is focused", async () => {
    render(<Fixture />);
    await settled();
    const last = viewport().querySelector("article:last-child")!;
    act(() => document.getSelection()!.selectAllChildren(last));
    const top = viewport().scrollTop;
    controls.add();
    await settled();
    expect(viewport().scrollTop).toBe(top);
    await expect.element(page.getByRole("button", { name: "Latest, 1 new" })).toBeVisible();

    act(() => document.getSelection()!.removeAllRanges());
    await page.getByRole("button", { name: "Latest, 1 new" }).click();
    await settled();
    act(() => document.querySelector<HTMLElement>("article button")!.focus());
    await settled();
    expect(viewport().hasAttribute("data-following")).toBe(false);
  });

  it("keeps following after the button is used while text is still selected", async () => {
    render(<Fixture />);
    await settled();
    act(() => document.getSelection()!.selectAllChildren(viewport().querySelector("article")!));
    controls.add();
    await settled();
    // A pointer press on the button would clear the selection by itself.
    act(() => page.getByRole("button", { name: "Latest, 1 new" }).element().focus());
    await userEvent.keyboard("{Enter}");
    controls.add();
    await settled();
    expect(viewport().hasAttribute("data-following")).toBe(true);
    expect(gap()).toBeLessThan(2);
  });

  it("moves focus from the button to the viewport when scrolling to the end removes it", async () => {
    render(<Fixture />);
    await settled();
    viewport().scrollTop = 0;
    const latest = page.getByRole("button", { name: "Latest, 0 new" });
    await expect.element(latest).toBeVisible();
    act(() => latest.element().focus());
    viewport().scrollTop = viewport().scrollHeight;
    await expect.element(latest).not.toBeInTheDocument();
    await expect.poll(() => document.activeElement).toBe(viewport());
  });

  it("does not count a replaced list as new messages", async () => {
    const { rerender } = render(<Fixture />);
    await settled();
    viewport().scrollTop = 0;
    await expect.poll(() => viewport().hasAttribute("data-following")).toBe(false);
    rerender(<Fixture list="b" />);
    await settled();
    controls.add();
    await settled();
    await expect.element(page.getByRole("button", { name: "Latest, 1 new" })).toBeVisible();
  });
});
