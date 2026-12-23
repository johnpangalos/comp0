import { useState } from "react";
import { Portraits } from "../portraits.js";
import {
  Button,
  PresenceAnnouncement,
  PresenceItem,
  PresenceList,
  Switch,
  type PresenceChange,
} from "@comp0/react";

const everyone = ["Maya", "Jon", "Priya", "Diego"].map((name) => ({
  value: name.toLowerCase(),
  name,
}));

const names = new Intl.ListFormat("en");

function describe({ joined, left }: PresenceChange) {
  const parts = [];
  if (joined.length) parts.push(`${names.format(joined.map(({ name }) => name))} joined.`);
  if (left.length) parts.push(`${names.format(left.map(({ name }) => name))} left.`);
  return parts.join(" ");
}

export function Example() {
  const [here, setHere] = useState(everyone.slice(0, 2));
  const [announce, setAnnounce] = useState(true);

  return (
    <div className="grid w-full max-w-sm gap-4 rounded-2xl border border-zinc-950/10 bg-white dark:border-white/10 dark:bg-zinc-900 p-4">
      <PresenceList aria-label="Here now" className="flex min-h-14 flex-wrap gap-3">
        {here.map((person) => (
          <PresenceItem
            key={person.value}
            className="grid justify-items-center gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            <Portraits names={[person.name]} size={36} />
            {person.name}
          </PresenceItem>
        ))}
      </PresenceList>
      <PresenceAnnouncement
        people={here}
        muted={!announce}
        className="min-h-5 text-sm text-zinc-600 dark:text-zinc-400"
      >
        {describe}
      </PresenceAnnouncement>
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={here.length === everyone.length}
          onClick={() => setHere(everyone.slice(0, here.length + 1))}
          className="rounded-lg border border-zinc-950/10 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-xs outline-zinc-500 hover:bg-zinc-50 focus-visible:outline-2 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:outline-zinc-300 dark:hover:bg-zinc-800 disabled:opacity-50"
        >
          Someone joins
        </Button>
        <Button
          disabled={here.length === 0}
          onClick={() => setHere(here.slice(0, -1))}
          className="rounded-lg border border-zinc-950/10 bg-white px-3 py-2 text-sm font-medium text-zinc-900 shadow-xs outline-zinc-500 hover:bg-zinc-50 focus-visible:outline-2 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:outline-zinc-300 dark:hover:bg-zinc-800 disabled:opacity-50"
        >
          Someone leaves
        </Button>
      </div>
      <Switch
        checked={announce}
        onChange={setAnnounce}
        className="group flex min-h-8 cursor-pointer items-center gap-2.5 text-sm font-medium"
      >
        <span className="h-5 w-9 shrink-0 rounded-full bg-zinc-500 p-0.5 ring-2 ring-transparent transition-colors group-data-checked:bg-zinc-900 group-data-focus-visible:ring-zinc-500 motion-reduce:transition-none dark:bg-zinc-500 dark:group-data-checked:bg-zinc-100">
          <span className="block size-4 rounded-full bg-white shadow-sm transition-transform group-data-checked:translate-x-4 motion-reduce:transition-none dark:group-data-checked:bg-zinc-900" />
        </span>
        Announce who joins and leaves
      </Switch>
    </div>
  );
}
