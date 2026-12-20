import { afterEach, describe, expect, it, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";
import { expectNoAxeViolations } from "../../test/axe.js";
import { cleanupRoots, render } from "../../test/render.js";
import {
  TextReview,
  TextReviewAdd,
  TextReviewPassage,
  TextReviewComment,
  TextReviewSelection,
  type TextReviewAnchor,
} from "./index.js";

afterEach(cleanupRoots);

function textBox(first: Text, from: number, to: number) {
  const range = document.createRange();
  range.setStart(first, from);
  range.setEnd(first, to);
  return range.getBoundingClientRect();
}

describe("TextReview", () => {
  it("captures a native pointer selection that spans inline markup", async () => {
    const add = vi.fn();
    const { container } = render(
      <TextReview annotations={[]} onCreate={add}>
        <TextReviewPassage id="passage" style={{ font: "20px monospace" }}>
          Alpha <strong>bravo</strong> charlie
        </TextReviewPassage>
        <TextReviewAdd>Add highlight</TextReviewAdd>
      </TextReview>,
    );
    const paragraph = container.querySelector("#passage")!;
    const first = textBox(paragraph.firstChild as Text, 0, 1);
    const last = textBox(paragraph.querySelector("strong")!.firstChild as Text, 4, 5);
    const bounds = paragraph.getBoundingClientRect();

    await commands.pointerSequence([
      {
        type: "move",
        selector: "#passage",
        x: first.left - bounds.left + 1,
        y: first.top - bounds.top + first.height / 2,
      },
      { type: "down" },
      {
        type: "move",
        selector: "#passage",
        x: last.right - bounds.left - 1,
        y: last.top - bounds.top + last.height / 2,
        steps: 6,
      },
      { type: "up" },
    ]);
    await expect.element(page.getByRole("button", { name: "Add highlight" })).toBeEnabled();
    await userEvent.click(page.getByRole("button", { name: "Add highlight" }));

    expect(add).toHaveBeenCalledExactlyOnceWith({
      start: 0,
      end: 11,
      exact: "Alpha bravo",
      prefix: "",
      suffix: " charlie",
    });
  });

  it("supports native keyboard selection and keeps the saved range after wrapping and replacing markup", async () => {
    const add = vi.fn();
    const selected = vi.fn();
    const text = "Alpha bravo charlie delta";
    const app = (anchor?: TextReviewAnchor, narrow = false) => {
      let passage = (
        <>
          Alpha <strong>bravo</strong> charlie delta
        </>
      );
      if (narrow) passage = <em>{text}</em>;
      return (
        <TextReview
          annotations={anchor ? [{ value: "annotation", anchor }] : []}
          onCreate={add}
          onChange={selected}
        >
          <TextReviewPassage
            id="passage"
            style={{ width: narrow ? 78 : 400, font: "20px monospace" }}
          >
            {passage}
          </TextReviewPassage>
          <TextReviewSelection aria-label="Select text" />
          <TextReviewAdd>Add highlight</TextReviewAdd>
          <TextReviewComment value="annotation">Open comments</TextReviewComment>
        </TextReview>
      );
    };
    const { rerender } = render(app());
    await userEvent.tab();
    await expect.element(page.getByRole("textbox", { name: "Select text" })).toHaveFocus();
    await userEvent.keyboard("{Control>}a{/Control}");
    await userEvent.tab();
    await expect.element(page.getByRole("button", { name: "Add highlight" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(add).toHaveBeenCalledExactlyOnceWith({
      start: 0,
      end: text.length,
      exact: text,
      prefix: "",
      suffix: "",
    });

    rerender(app(add.mock.calls[0]![0]));
    let range = [...CSS.highlights.get("comp0-text-review")!][0]!;
    expect(range.toString()).toBe(text);
    expect((range as Range).getClientRects().length).toBeGreaterThan(0);

    rerender(app(add.mock.calls[0]![0], true));
    await expect
      .poll(() => [...CSS.highlights.get("comp0-text-review")!][0]!.toString())
      .toBe(text);
    range = [...CSS.highlights.get("comp0-text-review")!][0]!;
    expect((range as Range).getClientRects().length).toBeGreaterThan(1);
    await userEvent.click(page.getByRole("button", { name: "Open comments" }));
    expect(selected).toHaveBeenCalledExactlyOnceWith("annotation");
    await expect
      .element(page.getByRole("button", { name: "Open comments" }))
      .toHaveAttribute("aria-pressed", "true");
    await expect
      .element(page.getByRole("button", { name: "Open comments" }))
      .toHaveAttribute("data-selected");
    await expectNoAxeViolations(document.body, "text review with a selected annotation");
    expect([...CSS.highlights.get("comp0-text-review-active")!][0]!.toString()).toBe(text);
  });

  it("brings an offscreen annotation into its scrollport without moving keyboard focus", async () => {
    const before = "Earlier text";
    const quote = "Review this line";
    const selection = {
      start: before.length,
      end: before.length + quote.length,
      exact: quote,
      prefix: before,
      suffix: "",
    };
    const { container } = render(
      <TextReview annotations={[{ value: "lower", anchor: selection }]}>
        <TextReviewPassage
          id="scrollport"
          tabIndex={-1}
          style={{ maxHeight: 80, overflowY: "auto" }}
        >
          <p style={{ minHeight: 300 }}>{before}</p>
          <p>{quote}</p>
        </TextReviewPassage>
        <TextReviewComment value="lower">Open review comment</TextReviewComment>
      </TextReview>,
    );
    const scrollport = container.querySelector("#scrollport")!;
    expect(scrollport.scrollTop).toBe(0);
    await userEvent.tab();
    await expect.element(page.getByRole("button", { name: "Open review comment" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => scrollport.scrollTop).toBeGreaterThan(0);
    await expect.element(page.getByRole("button", { name: "Open review comment" })).toHaveFocus();
    // The scrollport fixture is deliberately not focusable, so check the activated button.
    await expectNoAxeViolations(
      page.getByRole("button", { name: "Open review comment" }).element(),
      "text review after revealing a comment",
    );
  });
  it("maps keyboard selection through CRLF and keeps focus after adding", async () => {
    const add = vi.fn();
    const text = "Alpha\r\nBeta";
    render(
      <TextReview annotations={[]} onCreate={add}>
        <TextReviewPassage>{text}</TextReviewPassage>
        <TextReviewSelection aria-label="Select text" />
        <TextReviewAdd>Add highlight</TextReviewAdd>
        <button type="button">Next control</button>
      </TextReview>,
    );
    const source = page.getByRole("textbox", { name: "Select text" });
    const button = page.getByRole("button", { name: "Add highlight" });
    await userEvent.tab();
    await expect.element(source).toHaveFocus();
    await userEvent.keyboard("{Control>}a{/Control}");
    await userEvent.tab();
    await expect.element(button).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(add).toHaveBeenCalledExactlyOnceWith({
      start: 0,
      end: text.length,
      exact: text,
      prefix: "",
      suffix: "",
    });
    await expect.element(button).toHaveFocus();
    await expect.element(button).toHaveAttribute("aria-disabled", "true");
    await userEvent.keyboard("{Enter}");
    expect(add).toHaveBeenCalledTimes(1);
    await userEvent.tab();
    await expect.element(page.getByRole("button", { name: "Next control" })).toHaveFocus();
    expect((button.element() as HTMLButtonElement).disabled).toBe(true);
    await expectNoAxeViolations(document.body, "text review after adding an annotation");
  });

  it("anchors a partial keyboard selection after CRLF to the original text", async () => {
    const add = vi.fn();
    render(
      <TextReview annotations={[]} onCreate={add}>
        <TextReviewPassage>{"Alpha\r\nBeta"}</TextReviewPassage>
        <TextReviewSelection aria-label="Select text" />
        <TextReviewAdd>Add highlight</TextReviewAdd>
      </TextReview>,
    );
    const source = page.getByRole("textbox", { name: "Select text" });
    await userEvent.tab();
    await expect.element(source).toHaveFocus();
    // The textarea shows "Alpha\nBeta", so "Beta" is 6 to 10 there and 7 to 11 in the passage.
    (source.element() as HTMLTextAreaElement).setSelectionRange(6, 10);
    await userEvent.keyboard("{Shift}");
    await userEvent.click(page.getByRole("button", { name: "Add highlight" }));
    expect(add).toHaveBeenCalledExactlyOnceWith({
      start: 7,
      end: 11,
      exact: "Beta",
      prefix: "Alpha\r\n",
      suffix: "",
    });
  });

  it("reveals a horizontally clipped passage without moving focus", async () => {
    const before = "x".repeat(160);
    const quote = "target passage";
    const anchor = {
      start: before.length,
      end: before.length + quote.length,
      exact: quote,
      prefix: before.slice(-32),
      suffix: "",
    };
    const { container } = render(
      <TextReview annotations={[{ value: "annotation", anchor }]}>
        <div id="horizontal" tabIndex={-1} style={{ width: 300, overflowX: "auto" }}>
          <TextReviewPassage style={{ whiteSpace: "pre", fontFamily: "monospace" }}>
            {before + quote}
          </TextReviewPassage>
        </div>
        <TextReviewComment value="annotation">Open comment</TextReviewComment>
      </TextReview>,
    );
    const scrollport = container.querySelector("#horizontal")!;
    expect(scrollport.scrollLeft).toBe(0);
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => scrollport.scrollLeft).toBeGreaterThan(0);
    const range = [...CSS.highlights.get("comp0-text-review-active")!][0]! as Range;
    expect(range.getBoundingClientRect().right).toBeLessThanOrEqual(
      scrollport.getBoundingClientRect().right + 1,
    );
    await expect.element(page.getByRole("button", { name: "Open comment" })).toHaveFocus();
  });
});

it("moves just the selected range and leaves another review intact on unmount", async () => {
  const annotations = ["Alpha", "Bravo"].map((value, index) => ({
    value,
    anchor: { start: index * 6, end: index * 6 + 5, exact: value, prefix: "", suffix: "" },
  }));
  function review(value: string | null) {
    return (
      <TextReview annotations={annotations} value={value}>
        <TextReviewPassage>Alpha Bravo</TextReviewPassage>
      </TextReview>
    );
  }
  const first = render(review("Alpha"));
  const second = render(review("Bravo"));
  const active = () => [...CSS.highlights.get("comp0-text-review-active")!];
  const normal = () => [...CSS.highlights.get("comp0-text-review")!];
  const [alpha, otherBravo] = active();
  const [bravo, otherAlpha] = normal();
  first.rerender(review("Bravo"));
  expect(active()).toEqual([otherBravo, bravo]);
  expect(normal()).toEqual([otherAlpha, alpha]);
  expect(active()[1]).toBe(bravo);
  await expectNoAxeViolations(document.body, "two active text reviews");
  first.rerender(review(null));
  expect(active()).toEqual([otherBravo]);
  first.unmount();
  expect(normal()).toEqual([otherAlpha]);
  second.unmount();
  expect(CSS.highlights.has("comp0-text-review")).toBe(false);
  expect(CSS.highlights.has("comp0-text-review-active")).toBe(false);
});

it("prefers the active highlight, then the last overlapping annotation on a pointer click", async () => {
  const onChange = vi.fn();
  const anchor = { start: 0, end: 5, exact: "Alpha", prefix: "", suffix: "" };
  const annotations = ["first", "second"].map((value) => ({ value, anchor }));
  function passage(value: string | null) {
    return (
      <TextReview value={value} onChange={onChange} annotations={annotations}>
        <TextReviewPassage>
          <span>Alpha</span>
        </TextReviewPassage>
      </TextReview>
    );
  }
  const { rerender } = render(passage("first"));
  await userEvent.click(page.getByText("Alpha"));
  expect(onChange).not.toHaveBeenCalled();
  rerender(passage(null));
  await userEvent.click(page.getByText("Alpha"));
  expect(onChange).toHaveBeenCalledExactlyOnceWith("second");
  await expectNoAxeViolations(document.body, "overlapping review annotations");
});

it("removes a batch of shared ranges without disturbing other reviews or author highlights", () => {
  const annotations = Array.from({ length: 12 }, (_, start) => ({
    value: String(start),
    anchor: { start, end: start + 1, exact: "x", prefix: "", suffix: "" },
  }));
  function review() {
    return render(
      <TextReview annotations={annotations} value="0">
        <TextReviewPassage>xxxxxxxxxxxx</TextReviewPassage>
      </TextReview>,
    );
  }
  const first = review();
  const normal = CSS.highlights.get("comp0-text-review")!;
  const active = CSS.highlights.get("comp0-text-review-active")!;
  const original = [...normal];
  const selection = [...active];
  const second = review();
  expect(normal.size).toBe(22);
  second.unmount();
  expect(CSS.highlights.get("comp0-text-review")).toBe(normal);
  expect([...normal]).toEqual(original);
  expect([...active]).toEqual(selection);
  const author = new Highlight(original[0]!);
  CSS.highlights.set("author", author);
  try {
    const order = [...CSS.highlights.keys()];
    const third = review();
    third.unmount();
    expect([...CSS.highlights.keys()]).toEqual(order);
    expect([...normal]).toEqual(original);
    first.unmount();
    expect([...CSS.highlights.keys()]).toEqual(["author"]);
  } finally {
    CSS.highlights.delete("author");
  }
});
