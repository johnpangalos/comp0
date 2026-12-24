import {
  AutocompleteEmpty,
  Button,
  Label,
  ListBox,
  Tag,
  TagList,
  TagPicker,
  TagPickerInput,
  TagPickerOption,
  TextField,
  containsText,
} from "@comp0/react";
import { XMarkIcon } from "@heroicons/react/16/solid";

const frameworks = ["React", "Vue", "Svelte", "Solid"];

export function Example() {
  return (
    <TagPicker
      name="framework"
      defaultValue={["React"]}
      filter={containsText}
      className="grid w-full max-w-xs gap-3"
    >
      {({ remove, value }) => (
        <>
          <TagList aria-label="Selected frameworks" className="flex flex-wrap gap-2 empty:hidden">
            {value.map((framework) => (
              <Tag
                key={framework}
                value={framework}
                className="rounded-full bg-zinc-100 text-zinc-800 outline-zinc-900 focus-visible:outline-2 dark:bg-zinc-800 dark:text-zinc-100 dark:outline-zinc-100 [&>[role=gridcell]]:flex [&>[role=gridcell]]:items-center [&>[role=gridcell]]:gap-1.5 [&>[role=gridcell]]:px-3 [&>[role=gridcell]]:py-1.5"
              >
                <span className="text-base sm:text-sm">{framework}</span>
                <Button
                  aria-label={`Remove ${framework}`}
                  className="rounded-full p-0.5 text-zinc-900 hover:bg-zinc-200 dark:text-zinc-100 dark:hover:bg-zinc-800"
                  onClick={() => remove(framework)}
                >
                  <XMarkIcon className="size-3.5" aria-hidden="true" />
                </Button>
              </Tag>
            ))}
          </TagList>
          <TextField as="div" className="flex flex-col gap-1.5">
            <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Add a framework
            </Label>
            <TagPickerInput
              autoComplete="off"
              placeholder="Find a framework"
              className="w-full rounded-lg border border-zinc-500 bg-white px-3 py-2.5 text-base text-zinc-950 outline-zinc-900 focus-visible:outline-2 sm:py-2 sm:text-sm dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-100 shadow-xs"
            />
          </TextField>
          <ListBox
            aria-label="Frameworks"
            className="rounded-lg border border-zinc-950/10 bg-white p-1 empty:hidden dark:border-white/10 dark:bg-zinc-900"
          >
            {frameworks.map((framework) => (
              <TagPickerOption
                key={framework}
                value={framework}
                className="cursor-pointer rounded-md px-3 py-2.5 text-base text-zinc-800 outline-zinc-900 focus-visible:outline-2 data-active:outline-2 data-active:-outline-offset-2 data-active:outline-teal-600 dark:data-active:outline-teal-400 data-active:bg-zinc-100 data-active:text-zinc-800 sm:py-2 sm:text-sm dark:text-zinc-100 dark:outline-zinc-100 dark:data-active:bg-zinc-800 dark:data-active:text-zinc-100"
              >
                {framework}
              </TagPickerOption>
            ))}
          </ListBox>
          <AutocompleteEmpty className="px-1 text-sm text-zinc-600 empty:sr-only dark:text-zinc-400">
            No frameworks found
          </AutocompleteEmpty>
        </>
      )}
    </TagPicker>
  );
}
