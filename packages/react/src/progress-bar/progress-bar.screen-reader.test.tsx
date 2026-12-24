import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { Label } from "../field/index.js";
import { ProgressBar } from "./index.js";

function Upload() {
  const [value, setValue] = useState(0.4);
  return (
    <>
      <Label id="upload-label">Uploading photos</Label>
      <ProgressBar value={value} aria-labelledby="upload-label">
        <span />
      </ProgressBar>
      <button type="button" onClick={() => setValue((current) => Math.min(1, current + 0.2))}>
        Advance
      </button>
      <ProgressBar aria-label="Preparing download">
        <span />
      </ProgressBar>
    </>
  );
}

async function start() {
  const view = setup(<Upload />);
  await act(() => virtual.start({ container: view.container }));
  return view;
}

async function read(steps: number) {
  await virtual.clearSpokenPhraseLog();
  for (let step = 0; step < steps; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

const uploading = (percent: number) =>
  `progressbar, Uploading photos, max value 1, min value 0, current value ${percent}%`;

describe("progress bar for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("says each bar's name and value, and no value for an unknown one", async () => {
    await start();
    const spoken = await read(5);
    expect(spoken).toContain(uploading(40));
    expect(spoken).toContain("progressbar, Preparing download, max value 1, min value 0");
  });

  it("says the new value after it advances", async () => {
    const { user } = await start();
    await user.tab();
    await user.keyboard("{Enter}");
    const spoken = await read(8);
    expect(spoken).toContain(uploading(60));
    expect(spoken).not.toContain(uploading(40));
  });
});
