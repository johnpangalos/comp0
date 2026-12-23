import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "../../test/render.js";
import {
  PresenceAnnouncement,
  PresenceItem,
  PresenceList,
  type PresenceAnnouncementProps,
  type PresenceChange,
} from "./index.js";

const names = (people: PresenceChange["joined"]) => people.map((person) => person.name).join("+");
const people = (...all: string[]) => all.map((name) => ({ value: name, name }));

function Fixture(props: Omit<PresenceAnnouncementProps, "children">) {
  return (
    <>
      <PresenceList aria-label="Here now">
        {props.people.map((person) => (
          <PresenceItem key={person.value}>{person.name}</PresenceItem>
        ))}
      </PresenceList>
      <PresenceAnnouncement {...props}>
        {({ joined, left }) => `in:${names(joined)} out:${names(left)}`}
      </PresenceAnnouncement>
    </>
  );
}

const advance = (time: number) => act(() => vi.advanceTimersByTime(time));

describe("presence composition", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("says nothing about who was already here, then groups arrivals", () => {
    const { getByRole, rerender } = render(<Fixture people={people("Ada")} />);
    advance(10_000);
    expect(getByRole("status").textContent).toBe("");
    rerender(<Fixture people={people("Ada", "Maya")} />);
    advance(1000);
    rerender(<Fixture people={people("Ada", "Maya", "Jon")} />);
    advance(2000);
    expect(getByRole("status").textContent).toBe("in:Maya+Jon out:");
  });

  it("ignores a dropped connection that comes back, and announces a real departure", () => {
    const { getByRole, rerender } = render(<Fixture people={people("Ada", "Maya")} />);
    rerender(<Fixture people={people("Ada")} />);
    advance(2000);
    rerender(<Fixture people={people("Ada", "Maya")} />);
    advance(10_000);
    expect(getByRole("status").textContent).toBe("");
    rerender(<Fixture people={people("Ada")} />);
    advance(3000);
    expect(getByRole("status").textContent).toBe("in: out:Maya");
  });

  it("gives someone who leaves late in a round the full delay", () => {
    const { getByRole, rerender } = render(<Fixture people={people("Ada", "Maya")} />);
    rerender(<Fixture people={people("Ada", "Maya", "Jon")} />);
    advance(2900);
    rerender(<Fixture people={people("Ada", "Jon")} />);
    advance(100);
    expect(getByRole("status").textContent).toBe("in:Jon out:");
    advance(2900);
    expect(getByRole("status").textContent).toBe("in: out:Maya");
  });

  it("stays quiet while muted and does not catch up afterwards", () => {
    const { getByRole, rerender } = render(<Fixture muted people={people("Ada")} />);
    rerender(<Fixture muted people={people("Ada", "Maya")} />);
    advance(3000);
    rerender(<Fixture people={people("Ada", "Maya")} />);
    advance(10_000);
    expect(getByRole("status").textContent).toBe("");
  });
});
