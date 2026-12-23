import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  Message,
  MessageAuthor,
  MessageContent,
  Messages,
  MessagesFollow,
  MessagesLatest,
  MessagesViewport,
} from "../index.js";

function Chat() {
  const [notes, setNotes] = useState(["The 08:15 is the later one.", "It leaves platform two."]);
  return (
    <>
      <MessagesFollow as="div">
        <MessagesViewport aria-label="Travel chat">
          <Messages aria-label="Messages">
            {notes.map((note, index) => (
              <Message key={note} from="assistant">
                <MessageAuthor>Travel desk</MessageAuthor>
                <MessageContent>{note}</MessageContent>
                {index === 0 && <button type="button">Copy</button>}
              </Message>
            ))}
          </Messages>
        </MessagesViewport>
        <MessagesLatest>{(unseen) => (unseen === 0 ? "Latest" : `${unseen} new`)}</MessagesLatest>
      </MessagesFollow>
      <button type="button" onClick={() => setNotes((all) => [...all, "Bring your ticket."])}>
        Ask again
      </button>
    </>
  );
}

async function start() {
  const view = setup(<Chat />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("messages viewport for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the region's name when the keyboard reaches it", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("region, Travel chat");
  });

  it("reads the log and its messages, and no button back while at the end", async () => {
    await start();
    for (let step = 0; step < 18; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("log, Messages");
    expect(spoken).toContain("Travel desk");
    expect(spoken).toContain("It leaves platform two.");
    expect(spoken).not.toContain("button, Latest");
  });

  it("announces a message that arrives while the reader is away, and offers the way back", async () => {
    const { user, getByRole } = await start();
    await user.click(getByRole("button", { name: "Copy" }));
    await user.click(getByRole("button", { name: "Ask again" }));
    await expect
      .poll(async () => (await virtual.spokenPhraseLog()).join(" "))
      .toMatch(/polite: .*Bring your ticket\./);
    await user.tab({ shift: true });
    expect(await virtual.lastSpokenPhrase()).toBe("button, 1 new");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("region, Travel chat");
  });
});
