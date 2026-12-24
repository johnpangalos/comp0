import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Messages } from "./index.js";

function Fixture() {
  const [messages, setMessages] = useState(["Could you send the outline?"]);
  return (
    <>
      <Messages aria-label="Conversation with Ada">
        {messages.map((message) => (
          <p key={message}>{message}</p>
        ))}
      </Messages>
      <button type="button" onClick={() => setMessages([...messages, "I will share it today."])}>
        Send
      </button>
    </>
  );
}

async function start() {
  const view = setup(<Fixture />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("messages for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the named log and its messages", async () => {
    await start();
    for (let step = 0; step < 6; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("log, Conversation with Ada");
    expect(spoken).toContain("Could you send the outline?");
  });

  it("says a new message politely while focus stays where it is", async () => {
    const { user, getByRole } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: I will share it today.");
    expect(document.activeElement).toBe(getByRole("button"));
  });
});
