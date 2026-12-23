import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  ErrorSummary,
  ErrorSummaryLink,
  ErrorSummaryList,
  ErrorSummaryTitle,
  type ErrorSummaryProps,
} from "./index.js";

function Form(props: Pick<ErrorSummaryProps, "autoFocus">) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setShown(true)}>
        Continue
      </button>
      {shown && (
        <ErrorSummary {...props}>
          <ErrorSummaryTitle>There is a problem</ErrorSummaryTitle>
          <ErrorSummaryList>
            <li>
              <ErrorSummaryLink href="#email">Enter a valid email address</ErrorSummaryLink>
            </li>
          </ErrorSummaryList>
        </ErrorSummary>
      )}
      <input id="email" aria-label="Email" />
    </>
  );
}

describe("error summary for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  async function submit(options: Pick<ErrorSummaryProps, "autoFocus"> = {}) {
    const view = setup(<Form {...options} />);
    await act(() => virtual.start({ container: view.container }));
    await view.user.tab();
    await view.user.keyboard("{Enter}");
    return view;
  }

  it("says nothing about errors before there are any", async () => {
    const view = setup(<Form />);
    await act(() => virtual.start({ container: view.container }));
    for (let step = 0; step < 4; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("textbox, Email");
    expect(spoken.join()).not.toContain("problem");
  });

  it("says the alert's title when it appears and takes focus", async () => {
    const { user } = await submit();
    expect(await virtual.lastSpokenPhrase()).toBe("alert, There is a problem");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("link, Enter a valid email address");
  });

  it("reads an unfocused summary as an alert with its heading and list of links", async () => {
    await submit({ autoFocus: false });
    await virtual.clearSpokenPhraseLog();
    for (let step = 0; step < 12; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken.slice(spoken.indexOf("alert, There is a problem")).slice(0, 8)).toEqual([
      "alert, There is a problem",
      "heading, There is a problem, level 2",
      "list",
      "listitem, level 1, position 1, set size 1",
      "link, Enter a valid email address",
      "end of listitem, level 1, position 1, set size 1",
      "end of list",
      "end of alert, There is a problem",
    ]);
  });
});
