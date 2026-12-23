import { act, useState } from "react";
import { virtual } from "@guidepup/virtual-screen-reader";
import { afterEach, describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import { PresenceAnnouncement, PresenceItem, PresenceList, type PresenceChange } from "./index.js";

const everyone = ["Maya", "Jon", "Priya"].map((name) => ({ value: name, name }));

function describeChange({ joined, left }: PresenceChange) {
  const parts = [];
  if (joined.length) parts.push(`${joined.map(({ name }) => name).join(", ")} joined.`);
  if (left.length) parts.push(`${left.map(({ name }) => name).join(", ")} left.`);
  return parts.join(" ");
}

function Room() {
  const [here, setHere] = useState(everyone.slice(0, 2));
  const [announce, setAnnounce] = useState(true);
  return (
    <>
      <PresenceList aria-label="Here now">
        {here.map((person) => (
          <PresenceItem key={person.value}>{person.name}</PresenceItem>
        ))}
      </PresenceList>
      <PresenceAnnouncement people={here} muted={!announce} delay={20}>
        {describeChange}
      </PresenceAnnouncement>
      <button type="button" onClick={() => setHere(everyone.slice(0, here.length + 1))}>
        Someone joins
      </button>
      <button type="button" onClick={() => setHere(here.slice(0, -1))}>
        Someone leaves
      </button>
      <button type="button" aria-pressed={announce} onClick={() => setAnnounce(!announce)}>
        Announce
      </button>
    </>
  );
}

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 80)));

async function start() {
  const view = setup(<Room />);
  await act(() => virtual.start({ container: view.container }));
  const press = async (name: string) => {
    await view.user.click(view.getByRole("button", { name }));
    await settle();
  };
  return { ...view, press };
}

const announcements = async () =>
  (await virtual.spokenPhraseLog()).filter((phrase) => phrase.startsWith("polite:"));

describe("presence for a screen reader", () => {
  afterEach(async () => {
    await act(() => virtual.stop());
  });

  it("reads who is here as a named list, without announcing them", async () => {
    await start();
    await settle();
    for (let step = 0; step < 8; step++) await act(() => virtual.next());
    const spoken = await virtual.spokenPhraseLog();
    expect(spoken).toContain("list, Here now");
    expect(spoken).toContain("listitem, level 1, position 2, set size 2");
    expect(spoken).toContain("Jon");
    expect(await announcements()).toEqual([]);
  });

  it("announces who joined and who left", async () => {
    const { press } = await start();
    await press("Someone joins");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: Priya joined.");
    await press("Someone leaves");
    expect(await virtual.lastSpokenPhrase()).toBe("polite: Priya left.");
  });

  it("stays quiet while muted, and does not repeat old news when turned back on", async () => {
    const { press } = await start();
    await press("Someone joins");
    expect(await announcements()).toContain("polite: Priya joined.");
    await press("Announce");
    await press("Someone leaves");
    await virtual.clearSpokenPhraseLog();
    await press("Announce");
    expect(await announcements()).toEqual([]);
  });
});
