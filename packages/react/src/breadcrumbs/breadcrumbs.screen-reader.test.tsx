import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { BreadcrumbLink, Breadcrumbs } from "./index.js";

async function start() {
  const view = setup(
    <Breadcrumbs>
      <BreadcrumbLink href="#home">Home</BreadcrumbLink>
      <svg aria-hidden="true">
        <title>Chevron</title>
      </svg>
      <BreadcrumbLink href="#docs">Docs</BreadcrumbLink>
      <BreadcrumbLink href="#components" current>
        Components
      </BreadcrumbLink>
      <span aria-current="page">Breadcrumbs</span>
    </Breadcrumbs>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("breadcrumbs for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads the landmark, its links and which page is current, and no separator", async () => {
    await start();
    for (let step = 0; step < 9; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("navigation, Breadcrumbs");
    expect(spoken).toContain("link, Home");
    expect(spoken).toContain("link, Docs");
    expect(spoken).toContain("link, Components, current page");
    expect(spoken).toContain("current page");
    expect(spoken.join()).not.toContain("Chevron");
  });

  it("says each link when focus lands on it", async () => {
    const { user } = await start();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("link, Home");
    await user.tab();
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("link, Components, current page");
  });
});
