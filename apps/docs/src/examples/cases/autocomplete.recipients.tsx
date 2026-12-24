import { Portraits } from "../portraits.js";
import { useState } from "react";
import {
  Autocomplete,
  AutocompleteEmpty,
  Label,
  ListBox,
  ListBoxOption,
  SearchField,
  SearchFieldInput,
  Status,
  containsText,
} from "@comp0/react";

const contacts = [
  { email: "aisha@example.com", name: "Aisha Rahman" },
  { email: "diego@example.com", name: "Diego Santos" },
  { email: "mina@example.com", name: "Mina Park" },
];

export function Example() {
  const [query, setQuery] = useState("");
  const [recipients, setRecipients] = useState<string[]>(["mina@example.com"]);
  const [announcement, setAnnouncement] = useState("");

  function changeQuery(next: string) {
    setQuery(next);
    setAnnouncement("");
  }

  function addRecipient(email: string) {
    const name = contacts.find((contact) => contact.email === email)?.name;
    let message = `${name} added to recipients`;
    if (recipients.includes(email)) message = `${name} is already a recipient`;
    else setRecipients([...recipients, email]);
    setQuery("");
    setAnnouncement(message);
  }

  return (
    <Autocomplete filter={containsText} inputValue={query} onInputChange={changeQuery}>
      <SearchField as="div" className="flex w-full max-w-xs flex-col gap-1.5">
        <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Recipients</Label>
        <div className="flex flex-wrap gap-1 rounded-lg border border-zinc-500 bg-white p-1.5 dark:border-zinc-500 dark:bg-zinc-900">
          {recipients.map((recipient) => (
            <span
              key={recipient}
              className="inline-flex items-center gap-2 rounded-md bg-zinc-100 px-2 py-1 text-sm text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100"
            >
              <Portraits names={[recipient.split("@")[0]!]} size={20} />
              {contacts.find((contact) => contact.email === recipient)?.name}
            </span>
          ))}
          <SearchFieldInput
            autoComplete="off"
            className="min-w-28 flex-1 bg-transparent px-1 py-1 text-base text-zinc-950 outline-none sm:text-sm dark:text-zinc-50"
            placeholder="Add a person"
          />
        </div>
        <ListBox
          aria-label="Matching contacts"
          className="rounded-lg border border-zinc-950/10 bg-white p-1 empty:hidden dark:border-white/10 dark:bg-zinc-900"
          onChange={addRecipient}
        >
          {contacts.map((contact) => (
            <ListBoxOption
              key={contact.email}
              className="cursor-pointer rounded-md px-2 py-2.5 text-base text-zinc-800 data-active:outline-2 data-active:-outline-offset-2 data-active:outline-teal-600 dark:data-active:outline-teal-400 data-active:bg-zinc-100 data-active:text-zinc-800 data-selected:bg-zinc-100 data-selected:text-zinc-800 sm:py-1.5 sm:text-sm dark:text-zinc-100 dark:data-active:bg-zinc-800 dark:data-active:text-zinc-100 dark:data-selected:bg-zinc-800 dark:data-selected:text-zinc-100"
              textValue={`${contact.name} ${contact.email}`}
              value={contact.email}
            >
              <span className="float-left mr-2 mt-1">
                <Portraits names={[contact.name]} size={30} />
              </span>
              <span className="block">{contact.name}</span>
              <span className="block text-sm text-zinc-600 dark:text-zinc-400">
                {contact.email}
              </span>
            </ListBoxOption>
          ))}
        </ListBox>
        <AutocompleteEmpty className="px-1 text-sm text-zinc-600 empty:sr-only dark:text-zinc-400">
          No contacts found
        </AutocompleteEmpty>
        <Status className="sr-only">{announcement}</Status>
      </SearchField>
    </Autocomplete>
  );
}
