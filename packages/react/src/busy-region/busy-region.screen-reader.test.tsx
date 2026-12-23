import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Status } from "../status/Status.js";
import { BusyRegion } from "./index.js";

function Notes() {
  const [busy, setBusy] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setBusy(false)}>
        Finish
      </button>
      <BusyRegion aria-label="Release notes" as="section" busy={busy}>
        <ul>
          <li>Faster start</li>
          {busy && <li aria-hidden="true">placeholder</li>}
        </ul>
      </BusyRegion>
      <Status>{busy ? "" : "Release notes ready."}</Status>
    </>
  );
}

async function start() {
  const view = setup(<Notes />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function readAll() {
  for (let step = 0; step < 10; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("busy region for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says the region is busy and reads only what has arrived", async () => {
    await start();
    const spoken = await readAll();
    expect(spoken).toContain("region, Release notes, busy");
    expect(spoken).toContain("Faster start");
    expect(spoken).not.toContain("placeholder");
  });

  it("announces the paired status once the region settles", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(await virtual.spokenPhraseLog()).toContain("polite: Release notes ready.");
  });
});
