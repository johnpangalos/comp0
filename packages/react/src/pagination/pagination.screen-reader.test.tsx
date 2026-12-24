import { act } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  Pagination,
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationLast,
  PaginationList,
  PaginationNext,
  PaginationPage,
  PaginationPrevious,
} from "./index.js";

async function start(defaultValue: number) {
  const view = setup(
    <Pagination defaultValue={defaultValue} totalPages={20}>
      {({ pages }) => (
        <PaginationList>
          <PaginationItem>
            <PaginationFirst>«</PaginationFirst>
          </PaginationItem>
          <PaginationItem>
            <PaginationPrevious>‹</PaginationPrevious>
          </PaginationItem>
          {pages.map((entry) => (
            <PaginationItem key={entry}>
              {typeof entry === "number" && <PaginationPage value={entry}>{entry}</PaginationPage>}
              {typeof entry !== "number" && <PaginationEllipsis />}
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext>›</PaginationNext>
          </PaginationItem>
          <PaginationItem>
            <PaginationLast>»</PaginationLast>
          </PaginationItem>
        </PaginationList>
      )}
    </Pagination>,
  );
  await act(() => virtual.start({ container: view.container }));
  return view;
}

describe("pagination for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("names every control and says which page is current, without the ellipsis", async () => {
    await start(6);
    for (let step = 0; step < 50; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("navigation, Pagination");
    for (const name of ["First page", "Previous page", "Next page", "Last page", "Page 20"]) {
      expect(spoken).toContain(`button, ${name}`);
    }
    expect(spoken).toContain("button, Page 6, current page");
    expect(spoken.join(" ")).not.toContain("…");
  });

  it("says a newly chosen page is current when focus returns to it", async () => {
    const { user, getByRole } = await start(6);
    await act(() => getByRole("button", { name: "Page 7" }).focus());
    expect(await virtual.lastSpokenPhrase()).toBe("button, Page 7");
    await user.keyboard("{Enter}");
    await user.tab({ shift: true });
    await user.tab();
    expect(await virtual.lastSpokenPhrase()).toBe("button, Page 7, current page");
  });

  it("says the current page when the focused control runs out and disables", async () => {
    const { user, getByRole } = await start(6);
    await act(() => getByRole("button", { name: "Last page" }).focus());
    await user.keyboard("{Enter}");
    expect(await virtual.lastSpokenPhrase()).toBe("button, Page 20, current page");
  });

  it("says the controls that lead nowhere are disabled", async () => {
    await start(1);
    for (let step = 0; step < 16; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("button, First page, disabled");
    expect(spoken).toContain("button, Previous page, disabled");
  });
});
