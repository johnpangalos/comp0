import {
  Button,
  FieldError,
  Label,
  Select,
  SelectOption,
  SelectPopover,
  SelectTrigger,
  SelectValue,
} from "@comp0/react";
import { ChevronDownIcon } from "@heroicons/react/16/solid";

const sizes = ["Small", "Medium", "Large"];

export function Example() {
  return (
    <form
      className="flex w-full max-w-xs flex-col items-start gap-3"
      onSubmit={(event) => event.preventDefault()}
    >
      <Select
        as="div"
        className="flex w-full flex-col gap-1.5"
        name="size"
        required
        validate="native"
      >
        <Label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Shirt size</Label>
        <SelectTrigger className="flex w-full items-center justify-between gap-2 rounded-lg border border-zinc-500 bg-white px-3 py-2.5 text-left text-sm text-zinc-950 outline-zinc-900 focus-visible:outline-2 data-open:bg-zinc-50 aria-invalid:border-red-700 sm:py-2 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-zinc-100 dark:data-open:bg-zinc-800 dark:aria-invalid:border-red-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-medium shadow-xs">
          <SelectValue placeholder="None yet" />
          <ChevronDownIcon
            className="size-4 shrink-0 text-zinc-500 dark:text-zinc-400"
            aria-hidden="true"
          />
        </SelectTrigger>
        <FieldError className="text-sm text-red-700 dark:text-red-400">
          Choose a shirt size
        </FieldError>
        <SelectPopover
          placement="bottom"
          offset={4}
          className="w-[anchor-size(width)] rounded-lg border-0 bg-white p-1 shadow-lg ring-1 ring-zinc-950/10 dark:bg-zinc-900 dark:shadow-none dark:ring-white/10"
        >
          {sizes.map((size) => (
            <SelectOption
              key={size}
              className="cursor-pointer rounded-md px-2 py-2.5 text-sm text-zinc-800 hover:bg-zinc-100 data-active:outline-2 data-active:-outline-offset-2 data-active:outline-teal-600 dark:data-active:outline-teal-400 data-active:bg-zinc-100 data-active:text-zinc-950 sm:py-1.5 dark:text-zinc-100 dark:hover:bg-zinc-800 dark:data-active:bg-zinc-800 dark:data-active:text-zinc-50"
              value={size.toLowerCase()}
            >
              {size}
            </SelectOption>
          ))}
        </SelectPopover>
      </Select>
      <Button
        className="rounded-lg border border-zinc-950/10 px-3 py-2 text-sm font-medium text-zinc-800 shadow-xs hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-100 dark:hover:bg-zinc-800"
        type="submit"
      >
        Add to bag
      </Button>
    </form>
  );
}
