import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Messages } from "../messages/index.js";
import { Message, MessageAuthor, MessageContent, MessageTime } from "./index.js";

async function read(steps: number) {
  const view = setup(
    <Messages aria-label="Conversation with the travel desk">
      <Message from="user">
        <MessageAuthor>You</MessageAuthor>
        <MessageTime dateTime="2026-10-09T10:00:00Z">10:00</MessageTime>
        <MessageContent>Can I still make the 10:40?</MessageContent>
      </Message>
      <Message from="assistant" status="streaming">
        <MessageAuthor>Travel desk</MessageAuthor>
        <MessageContent>Yes.</MessageContent>
      </Message>
    </Messages>,
  );
  await act(() => virtual.start({ container: view.container }));
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("message for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads each message with its author first, and says which is still arriving", async () => {
    expect(await read(12)).toEqual([
      "log, Conversation with the travel desk",
      "article",
      "You",
      "time",
      "10:00",
      "end of time",
      "Can I still make the 10:40?",
      "end of article",
      "article, busy",
      "Travel desk",
      "Yes.",
      "end of article, busy",
      "end of log, Conversation with the travel desk",
    ]);
  });
});
