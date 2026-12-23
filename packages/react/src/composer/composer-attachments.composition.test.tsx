import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import {
  Composer,
  ComposerAttach,
  ComposerAttachment,
  ComposerAttachmentRemove,
  ComposerAttachments,
  ComposerInput,
  ComposerSend,
  type ComposerAttachmentStatus,
} from "./index.js";

type Item = { name: string; status: ComposerAttachmentStatus };

const png = (name: string) => new File(["x"], name, { type: "image/png" });

// jsdom has no DataTransfer.
const clipboard = (files: File[], text = "") =>
  ({
    files,
    types: text ? ["Files", "text/plain"] : ["Files"],
    getData: () => text,
  }) as unknown as DataTransfer;

function Fixture({ start = [], onSend }: { start?: Item[]; onSend?: (text: string) => void }) {
  const [items, setItems] = useState(start);
  const [rejected, setRejected] = useState("");
  return (
    <Composer
      accept="image/*"
      onSend={onSend}
      onAttach={(files) =>
        setItems((all) => [
          ...all,
          ...files.map(({ name }) => ({ name, status: "ready" as const })),
        ])
      }
      onAttachRejected={(files) => setRejected(files.map((file) => file.name).join())}
    >
      <ComposerAttachments
        aria-label="Attached files"
        onRemove={(value) => setItems((all) => all.filter((item) => item.name !== value))}
      >
        {items.map((item) => (
          <ComposerAttachment key={item.name} value={item.name} status={item.status}>
            {item.name}
            <ComposerAttachmentRemove aria-label={`Remove ${item.name}`} />
          </ComposerAttachment>
        ))}
      </ComposerAttachments>
      <ComposerInput aria-label="Message" />
      <ComposerAttach data-testid="picker">Attach</ComposerAttach>
      <ComposerSend>Send</ComposerSend>
      <output>{rejected}</output>
    </Composer>
  );
}

describe("composer attachments", () => {
  it("adds pasted and picked files, and reports ones that do not match", async () => {
    const { getByLabelText, getByTestId, getAllByRole, getByRole, user } = setup(<Fixture />);
    await user.click(getByLabelText("Message"));
    await user.paste(clipboard([png("a.png"), new File(["x"], "b.txt")]));
    await user.upload(getByTestId("picker"), png("c.png"));
    expect(getAllByRole("listitem").map((item) => item.textContent)).toEqual(["a.png", "c.png"]);
    expect(getByRole("status").textContent).toBe("b.txt");
    expect((getByTestId("picker") as HTMLInputElement).value).toBe("");
  });

  it("prefers text when the clipboard also has a picture of it", async () => {
    const { getByLabelText, queryAllByRole, user } = setup(<Fixture />);
    await user.click(getByLabelText("Message"));
    await user.paste(clipboard([png("cells.png")], "1 2 3"));
    expect((getByLabelText("Message") as HTMLTextAreaElement).value).toBe("1 2 3");
    expect(queryAllByRole("listitem")).toEqual([]);
  });

  it("sends files without text, but not while one is uploading or failed", async () => {
    const onSend = vi.fn();
    const { getByRole, getByLabelText, rerender, user } = setup(
      <Fixture key="1" onSend={onSend} start={[{ name: "a.png", status: "uploading" }]} />,
    );
    const send = () => getByRole("button", { name: "Send" }) as HTMLButtonElement;
    await user.type(getByLabelText("Message"), "Look{Enter}");
    expect(send().disabled).toBe(true);
    rerender(<Fixture key="2" onSend={onSend} start={[{ name: "a.png", status: "error" }]} />);
    expect(send().disabled).toBe(true);
    expect(onSend).not.toHaveBeenCalled();
    rerender(<Fixture key="3" onSend={onSend} start={[{ name: "a.png", status: "ready" }]} />);
    await user.type(getByLabelText("Message"), "{Enter}");
    expect(onSend).toHaveBeenCalledExactlyOnceWith("");
  });

  it("moves to the next remove button, then to the input", async () => {
    const { getByRole, getByLabelText, user } = setup(
      <Fixture
        start={[
          { name: "a.png", status: "ready" },
          { name: "b.png", status: "ready" },
        ]}
      />,
    );
    await user.click(getByRole("button", { name: "Remove a.png" }));
    expect(document.activeElement).toBe(getByRole("button", { name: "Remove b.png" }));
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(getByLabelText("Message"));
  });
});
