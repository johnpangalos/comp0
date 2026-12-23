import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Output } from "./index.js";

function Price() {
  const [seats, setSeats] = useState(5);
  return (
    <form>
      <button type="button" onClick={() => setSeats((count) => count + 1)}>
        Add a seat
      </button>
      <Output name="total">${seats * 12}</Output> a month
    </form>
  );
}

async function start() {
  const view = setup(<Price />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("output for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the result as a status", async () => {
    await start();
    for (let step = 0; step < 5; step++) await act(() => virtual.next());
    expect(await virtual.spokenPhraseLog()).toContain("status");
  });

  it("announces a new result without taking focus", async () => {
    const { user, getByRole } = await start();
    const add = getByRole("button", { name: "Add a seat" });
    await user.click(add);
    await expect.poll(() => virtual.spokenPhraseLog()).toContain("polite: $72");
    expect(document.activeElement).toBe(add);
  });
});
