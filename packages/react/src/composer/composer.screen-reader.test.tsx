import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Status } from "../index.js";
import {
  Composer,
  ComposerAttach,
  ComposerAttachment,
  ComposerAttachmentRemove,
  ComposerAttachments,
  ComposerInput,
  ComposerSend,
  ComposerStop,
} from "./index.js";

function Chat() {
  const [generating, setGenerating] = useState(false);
  const [files, setFiles] = useState(["plan.pdf", "map.png"]);
  return (
    <>
      <Composer
        generating={generating}
        onSend={() => setGenerating(true)}
        onStop={() => setGenerating(false)}
        onAttach={() => {}}
      >
        <ComposerAttachments
          aria-label="Attached files"
          onRemove={(value) => setFiles((all) => all.filter((file) => file !== value))}
        >
          {files.map((file) => (
            <ComposerAttachment
              key={file}
              value={file}
              status={file === "map.png" ? "uploading" : "ready"}
            >
              {file}
              <ComposerAttachmentRemove aria-label={`Remove ${file}`}>x</ComposerAttachmentRemove>
            </ComposerAttachment>
          ))}
        </ComposerAttachments>
        <ComposerAttach aria-label="Attach files" />
        <ComposerInput aria-label="Message" aria-describedby="hint" />
        {!generating && <ComposerSend aria-label="Send" />}
        <ComposerStop aria-label="Stop" />
      </Composer>
      <p id="hint">Press Enter to send.</p>
      <Status>{generating ? "Writing a reply." : ""}</Status>
    </>
  );
}

async function start() {
  const view = setup(<Chat />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

const input = "textbox, Message, Press Enter to send.";

describe("composer for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the files, which one is uploading, the label and that nothing can be sent", async () => {
    await start();
    for (let step = 0; step < 24; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("list, Attached files");
    expect(spoken).toContain("listitem, level 1, position 1, set size 2");
    expect(spoken).toContain("listitem, level 1, busy, position 2, set size 2");
    expect(spoken).toContain("button, Remove map.png");
    expect(spoken).toContain("Attach files");
    expect(spoken).toContain(input);
    expect(spoken).toContain("button, Send, disabled");
    expect(spoken.join()).not.toContain("Stop");
  });

  it("says where focus lands as files are removed", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Remove plan.pdf");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Remove map.png");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe(input);
  });

  it("returns to the labelled input after sending and after stopping, and says the reply", async () => {
    const { user, getByRole } = await start();
    await user.click(getByRole("button", { name: "Remove map.png" }));
    await user.click(getByRole("textbox"));
    await user.keyboard("Hi{Enter}");
    expect(await virtual.spokenPhraseLog()).toContain("polite: Writing a reply.");
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Stop");
    await user.keyboard("{Enter}");
    expect(await virtual.spokenPhraseLog()).toContain(input);
    expect(document.activeElement).toBe(getByRole("textbox"));
  });
});
