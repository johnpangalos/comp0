import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup } from "../../test/render.js";
import { Button } from "../button/index.js";
import {
  GridList,
  GridListDragHandle,
  GridListItem,
  GridListMoveButton,
  GridListReorderGroup,
} from "./index.js";

const share = vi.fn();
const keys = "key shortcuts Alt+ArrowUp Alt+ArrowDown";

function Files() {
  const [files, setFiles] = useState(["report.pdf", "photos.zip", "notes.txt"]);
  const [selected, setSelected] = useState("report.pdf");
  return (
    <>
      <input aria-label="Search" />
      <GridList
        aria-label="Files"
        value={selected}
        onChange={setSelected}
        onReorder={setFiles}
        canReorder={(next) => next.at(-1) === "notes.txt"}
      >
        {files.map((name) => (
          <GridListItem key={name} value={name} textValue={name} draggable={name !== "notes.txt"}>
            <GridListDragHandle aria-label={`Reorder ${name}`}>
              <svg aria-hidden="true" />
            </GridListDragHandle>
            <span>{name}</span>
            <Button onClick={share}>Share</Button>
          </GridListItem>
        ))}
      </GridList>
    </>
  );
}

const stages = { todo: "To do", done: "Done" };

function Board() {
  const [order, setOrder] = useState<Record<string, string[]>>({
    todo: ["search", "contrast"],
    done: [],
  });
  return (
    <GridListReorderGroup value={order} onChange={setOrder}>
      {(["todo", "done"] as const).map((name) => {
        const other = name === "todo" ? "done" : "todo";
        return (
          <section key={name} aria-labelledby={name}>
            <h3 id={name}>{stages[name]}</h3>
            <GridList name={name} aria-labelledby={name}>
              {order[name]!.map((task) => (
                <GridListItem key={task} value={task} textValue={task}>
                  <GridListDragHandle aria-label={`Drag ${task}`} />
                  <p>{task}</p>
                  <GridListMoveButton to={other} aria-label={`Move ${task} to ${stages[other]}`}>
                    <svg aria-hidden="true" />
                  </GridListMoveButton>
                </GridListItem>
              ))}
            </GridList>
          </section>
        );
      })}
    </GridListReorderGroup>
  );
}

async function start(ui = <Files />) {
  const view = setup(ui);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read(steps: number) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("grid list for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the list, each row's selection and shortcuts, and its controls", async () => {
    await start();
    const spoken = await read(24);
    expect(spoken).toContain("grid, Files");
    expect(spoken).toContain(`row, report.pdf Share, ${keys}, selected`);
    expect(spoken).toContain(`row, photos.zip Share, ${keys}, not selected`);
    expect(spoken).toContain("row, notes.txt Share, not selected");
    expect(spoken).toContain(`button, Reorder photos.zip, ${keys}`);
    expect(spoken).toContain("button, Share");
    expect(spoken).not.toContain("button, Reorder notes.txt");
  });

  it("says the row and then its controls as the arrows move", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe(`row, report.pdf Share, ${keys}, selected`);
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe(`row, photos.zip Share, ${keys}, not selected`);
    await user.keyboard("{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe(`button, Reorder photos.zip, ${keys}`);
  });

  it("says the row is selected after Space", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.keyboard("{ArrowDown} {ArrowUp}{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe(`row, photos.zip Share, ${keys}, selected`);
  });

  it("acts on a letter only while a row has focus", async () => {
    const { user } = await start();
    await user.tab();
    await virtual.clearSpokenPhraseLog();
    await user.keyboard("p");
    expect(await virtual.spokenPhraseLog()).not.toContainEqual(expect.stringMatching(/^row/));
    await user.tab();
    await user.keyboard("p");
    expect(await virtual.lastSpokenPhrase()).toBe(`row, photos.zip Share, ${keys}, not selected`);
  });

  it("announces each step of a keyboard move from the drag handle", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.keyboard("{ArrowDown}{ArrowRight}");
    await virtual.clearSpokenPhraseLog();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "polite: Moving photos.zip. Use the arrow keys to choose a position, Enter to drop, Escape to cancel.",
    );
    await user.keyboard("{ArrowUp}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: Moving photos.zip to position 1 of 3.");
    await user.keyboard("{Escape}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: Cancelled moving photos.zip.");
    await user.keyboard("{Enter}{ArrowUp}{Enter}");
    expect(await virtual.spokenPhraseLog()).toContain(
      "polite: Moved photos.zip to position 1 of 3.",
    );
  });

  it("announces an Alt+Arrow move and a move that is not allowed", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await virtual.clearSpokenPhraseLog();
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(await virtual.spokenPhraseLog()).toContain(
      "polite: Moved report.pdf to position 2 of 3.",
    );
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: Cannot move report.pdf there.");
  });

  it("reads each board column by its heading and announces a move between them", async () => {
    const { user } = await start(<Board />);
    const spoken = await read(30);
    expect(spoken).toContain("grid, To do");
    expect(spoken).toContain("button, Move search to Done");
    await user.tab();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Move search to Done");
    await virtual.clearSpokenPhraseLog();
    await user.keyboard("{Enter}");
    expect(await virtual.spokenPhraseLog()).toContain(
      "polite: Moved search to Done, position 1 of 1.",
    );
  });
});
