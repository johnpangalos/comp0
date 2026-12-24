import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  Inventory,
  InventoryItem,
  InventoryMoveHandle,
  InventoryPreview,
  InventoryResizeHandle,
} from "./index.js";

async function start() {
  const view = setup(
    <Inventory
      aria-label="Store dashboard"
      columns={6}
      rows={2}
      defaultValue={[
        { value: "revenue", column: 1, row: 1, columnSpan: 3, rowSpan: 1 },
        { value: "orders", column: 4, row: 1, columnSpan: 2, rowSpan: 1 },
      ]}
    >
      <InventoryPreview />
      <InventoryItem value="revenue" textValue="Revenue">
        <h3>Revenue</h3>
        <InventoryMoveHandle>
          <svg aria-hidden="true" />
        </InventoryMoveHandle>
        <InventoryResizeHandle>
          <svg aria-hidden="true" />
        </InventoryResizeHandle>
      </InventoryItem>
      <InventoryItem value="orders" textValue="Orders">
        <h3>Orders</h3>
        <InventoryMoveHandle />
      </InventoryItem>
    </Inventory>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function readAll() {
  for (let step = 0; step < 16; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("inventory for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the named list, each card's position and contents, and the named handles", async () => {
    await start();
    const card = "listitem, level 1, key shortcuts ArrowLeft ArrowRight ArrowUp ArrowDown";
    const handle = "key shortcuts Enter Space ArrowLeft ArrowRight ArrowUp ArrowDown Escape";
    expect((await readAll()).slice(0, 12)).toEqual([
      "list, Store dashboard",
      `${card}, position 1, set size 2`,
      "heading, Revenue, level 3",
      `button, Move Revenue, ${handle}`,
      `button, Resize Revenue, ${handle}`,
      `end of ${card}, position 1, set size 2`,
      `${card}, position 2, set size 2`,
      "heading, Orders, level 3",
      `button, Move Orders, ${handle}`,
      `end of ${card}, position 2, set size 2`,
      "end of list, Store dashboard",
      "status",
    ]);
  });

  it("says each gesture's start, result and cancellation", async () => {
    const { user } = await start();
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "polite: Moving Revenue. Use the arrow keys to make changes, Enter to finish, Escape to cancel.",
    );
    await user.keyboard("{ArrowDown}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: Revenue moved to column 1, row 2.");
    await user.keyboard("{Escape}");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: Revenue change cancelled.");
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "polite: Resizing Revenue. Use the arrow keys to make changes, Enter to finish, Escape to cancel.",
    );
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe(
      "polite: Revenue resized to 3 columns by 2 rows.",
    );
  });

  it("says that a click on a handle waits for a cell", async () => {
    const { user, container } = await start();
    const [move, resize] = container.querySelectorAll("button");
    const list = container.querySelector("ol")!;
    Object.defineProperties(list, { clientWidth: { value: 600 }, clientHeight: { value: 200 } });
    for (const button of [move!, resize!]) {
      button.setPointerCapture = () => {};
      button.hasPointerCapture = () => false;
    }
    await user.click(move!);
    expect(await virtual.lastSpokenPhrase()).toBe(
      "polite: Moving Revenue. Click its new first cell, or use the arrow keys, Enter to finish, Escape to cancel.",
    );
    await user.keyboard("{Escape}");
    await user.click(resize!);
    expect(await virtual.lastSpokenPhrase()).toBe(
      "polite: Resizing Revenue. Click its new last cell, or use the arrow keys, Enter to finish, Escape to cancel.",
    );
  });
});
