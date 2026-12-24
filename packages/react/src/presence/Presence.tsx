import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { type AsProp, partElement } from "../internal/polymorphic.js";

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- Output represents a calculation result; this is advisory status. */

export type PresencePerson = {
  /** Stable identifier of the person. */
  value: string;
  name: string;
};

export type PresenceChange = {
  joined: readonly PresencePerson[];
  left: readonly PresencePerson[];
};

export type PresenceListProps = ComponentProps<"ul"> & AsProp;

/** The people who are here. Name it with `aria-label`. */
export function PresenceList({ as, ...props }: PresenceListProps) {
  const Part = partElement(as, "ul");
  return <Part data-comp0="presence-list" {...props} />;
}

export type PresenceItemProps = ComponentProps<"li"> & AsProp;

/** One person. Include the name as text, or as the image's `alt`. */
export function PresenceItem({ as, ...props }: PresenceItemProps) {
  const Part = partElement(as, "li");
  return <Part data-comp0="presence-item" {...props} />;
}

type Announcement = { id: number; change: PresenceChange };

export type PresenceAnnouncementProps = Omit<ComponentProps<"div">, "children" | "role"> &
  AsProp & {
    /** Everyone here now, without the person using the page. The first list is not announced. */
    people: readonly PresencePerson[];
    /**
     * How long, in milliseconds, someone must stay away to count as gone, so a dropped
     * connection is not announced as leaving and joining. Arrivals within the same time
     * are announced together. Defaults to 3000.
     */
    delay?: number | undefined;
    /** Stops the announcements. Give people a way to set it. */
    muted?: boolean | undefined;
    /** Turns a change into the words to announce. */
    children: (change: PresenceChange) => ReactNode;
  };

/**
 * A polite live region that says who joined and who left, several people at a time
 * rather than one by one. Hide it visually, or show it as a small notice.
 */
export function PresenceAnnouncement({
  as,
  people,
  delay = 3000,
  muted = false,
  children,
  ...props
}: PresenceAnnouncementProps) {
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  // What listeners were last told, which is what a change is measured against.
  const known = useRef<Map<string, PresencePerson> | null>(null);
  const missingSince = useRef(new Map<string, number>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // News that was silenced is old: unmuting must not say it again.
  if (muted && announcement) setAnnouncement(null);

  // Announces what is due and returns how long until someone else counts as gone.
  const check = useEffectEvent(() => {
    const told = known.current;
    if (!told) return Infinity;
    const here = new Set(people.map((person) => person.value));
    const joined = people.filter((person) => !told.has(person.value));
    const left: PresencePerson[] = [];
    const now = Date.now();
    let wait = Infinity;
    for (const person of told.values()) {
      if (here.has(person.value)) continue;
      const remaining = (missingSince.current.get(person.value) ?? now) + delay - now;
      if (remaining <= 0) left.push(person);
      else wait = Math.min(wait, remaining);
    }
    for (const person of joined) told.set(person.value, person);
    for (const person of left) {
      told.delete(person.value);
      missingSince.current.delete(person.value);
    }
    if (!muted && joined.length + left.length > 0) {
      setAnnouncement((last) => ({ id: (last?.id ?? 0) + 1, change: { joined, left } }));
    }
    return wait;
  });

  useEffect(() => {
    if (!known.current) {
      known.current = new Map(people.map((person) => [person.value, person]));
      return;
    }
    const told = known.current;
    const here = new Set(people.map((person) => person.value));
    const missing = missingSince.current;
    for (const value of here) missing.delete(value);
    for (const value of told.keys()) {
      if (!here.has(value) && !missing.has(value)) missing.set(value, Date.now());
    }
    const changed = missing.size > 0 || people.some((person) => !told.has(person.value));
    // A pending check keeps its time, so steady coming and going cannot postpone it forever.
    const run = () => {
      const wait = check();
      timer.current = wait < Infinity ? setTimeout(run, wait) : undefined;
    };
    if (changed && timer.current === undefined) timer.current = setTimeout(run, delay);
  }, [people, delay]);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      timer.current = undefined;
    },
    [],
  );

  let content: ReactNode = null;
  if (announcement) {
    // A new key replaces the text, so the same sentence twice is announced twice.
    content = <span key={announcement.id}>{children(announcement.change)}</span>;
  }

  const Part = partElement(as, "div");
  return (
    <Part data-comp0="presence-announcement" {...props} role="status">
      {content}
    </Part>
  );
}
