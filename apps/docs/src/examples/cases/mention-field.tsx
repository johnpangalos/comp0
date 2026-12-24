import { Portraits } from "../portraits.js";
import {
  AutocompleteEmpty,
  Label,
  ListBox,
  ListBoxOption,
  MentionField,
  MentionFieldInput,
  MentionFieldPopover,
} from "@comp0/react";

const teammates = [
  { name: "Aisha", role: "Design" },
  { name: "Diego", role: "Engineering" },
  { name: "Mina", role: "Research" },
  { name: "Ren", role: "Support" },
];

function startsWith(textValue: string, query: string) {
  return textValue.toLocaleLowerCase().startsWith(query.toLocaleLowerCase());
}

export function Example() {
  return (
    <MentionField
      as="div"
      className="flex w-full max-w-sm flex-col gap-1.5"
      defaultValue="Could @"
      filter={startsWith}
    >
      <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Message</Label>
      <MentionFieldInput
        className="min-h-28 w-full rounded-lg border border-zinc-500 bg-white px-3 py-2.5 text-base text-zinc-950 outline-zinc-500 focus-visible:outline-2 sm:py-2 sm:text-sm dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-300 shadow-xs"
        name="message"
        placeholder="Type @ to mention someone"
      />
      <MentionFieldPopover className="w-56 not-has-[[role=option]]:hidden rounded-lg border-0 bg-white shadow-lg ring-1 ring-zinc-950/10 dark:bg-zinc-900 dark:shadow-none dark:ring-white/10">
        <ListBox aria-label="Teammates" className="max-h-52 overflow-y-auto p-1 outline-none">
          {teammates.map((teammate) => (
            <ListBoxOption
              key={teammate.name}
              className="cursor-pointer rounded-md px-2 py-2 text-zinc-800 select-none data-active:outline-2 data-active:-outline-offset-2 data-active:outline-teal-600 dark:data-active:outline-teal-400 data-active:bg-teal-100 data-active:text-teal-950 dark:text-zinc-100 dark:data-active:bg-teal-950 dark:data-active:text-teal-50"
              textValue={teammate.name}
              value={teammate.name}
            >
              <span className="float-left mr-2 mt-1">
                <Portraits names={[teammate.name]} size={30} />
              </span>
              <span className="block text-sm font-medium">@{teammate.name}</span>
              <span className="block text-xs text-zinc-600 dark:text-zinc-400">
                {teammate.role}
              </span>
            </ListBoxOption>
          ))}
        </ListBox>
      </MentionFieldPopover>
      <AutocompleteEmpty className="px-1 text-sm text-zinc-600 empty:sr-only dark:text-zinc-400">
        No teammates found
      </AutocompleteEmpty>
    </MentionField>
  );
}
