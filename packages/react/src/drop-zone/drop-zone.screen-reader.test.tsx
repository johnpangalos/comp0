import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { FileTrigger } from "../file-trigger/index.js";
import { DropZone, type DropZoneProps } from "./index.js";

async function read(props: DropZoneProps) {
  const view = setup(
    <DropZone accept="image/png,image/jpeg" {...props}>
      <svg aria-hidden="true">
        <title>Upload arrow</title>
      </svg>
      <p>Drop PNG or JPEG images here</p>
      <FileTrigger accept="image/png,image/jpeg" multiple disabled={props.disabled}>
        Choose images
      </FileTrigger>
    </DropZone>,
  );
  await act(() => virtual.start({ container: view.container }));
  for (let step = 0; step < 8; step++) await act(() => virtual.next());
  return virtual.spokenPhraseLog();
}

describe("drop zone for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the instruction and the file chooser, and not the icon", async () => {
    const spoken = await read({});
    expect(spoken).toContain("Drop PNG or JPEG images here");
    expect(spoken).toContain("Choose images");
    expect(spoken.join()).not.toContain("Upload arrow");
  });

  it("says that a disabled zone, named as a group, is disabled", async () => {
    const spoken = await read({ role: "group", "aria-label": "Images", disabled: true });
    expect(spoken).toContain("group, Images, disabled");
  });
});
