import { Portraits } from "../portraits.js";
import { useState } from "react";
import {
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
  Resizer,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableColumn,
  TableFooter,
  TableHeader,
  TableRow,
  TableRowHeader,
  TextField,
  ToggleButton,
} from "@comp0/react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ArrowsUpDownIcon,
  CheckIcon,
  PencilSquareIcon,
  StarIcon,
} from "@heroicons/react/16/solid";

const initialPeople = [
  { id: "ada", name: "Ada Lovelace", role: "Engineer", city: "London" },
  { id: "grace", name: "Grace Hopper", role: "Admiral", city: "New York" },
  { id: "mary", name: "Mary Jackson", role: "Engineer", city: "Hampton" },
];
const columns = ["name", "role", "city"] as const;
type Column = (typeof columns)[number];
type Person = (typeof initialPeople)[number];

function EditPerson({ person, onSave }: { person: Person; onSave: (next: Person) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        aria-label={`Edit ${person.name}`}
        title="Edit"
        className="grid size-9 place-items-center rounded-md text-zinc-600 hover:bg-zinc-100 focus-visible:outline-2 dark:text-zinc-300 dark:hover:bg-zinc-800"
      >
        <PencilSquareIcon aria-hidden="true" className="size-4" />
      </DialogTrigger>
      <DialogContent
        unmountOnClose
        className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-xl bg-white p-5 text-zinc-950 shadow-xl ring-1 ring-zinc-950/10 backdrop:bg-zinc-950/40 dark:bg-zinc-900 dark:text-zinc-50 dark:ring-white/10"
      >
        <form
          className="grid gap-4 text-sm"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            onSave({
              ...person,
              role: String(data.get("role")).trim(),
              city: String(data.get("city")).trim(),
            });
            setOpen(false);
          }}
        >
          <DialogTitle className="text-lg font-semibold tracking-tight">
            Edit {person.name}
          </DialogTitle>
          {(["role", "city"] as const).map((field) => (
            <TextField key={field} as="div" required className="grid gap-1.5">
              <Label className="font-medium">{field === "role" ? "Role" : "City"}</Label>
              <Input
                name={field}
                defaultValue={person[field]}
                pattern=".*\S.*"
                className="min-w-0 rounded-lg border border-zinc-200 bg-transparent px-3 py-2 text-base shadow-xs focus-visible:outline-2 focus-visible:outline-zinc-500 sm:text-sm dark:border-zinc-700"
              />
            </TextField>
          ))}
          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <DialogClose className="rounded-lg border border-zinc-200 px-3 py-2 font-medium shadow-xs hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
              Cancel
            </DialogClose>
            <Button
              type="submit"
              className="rounded-lg bg-zinc-950 px-3 py-2 font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              Save changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function Example() {
  const [people, setPeople] = useState(initialPeople);
  const [sort, setSort] = useState<{ column: Column; direction: "ascending" | "descending" }>({
    column: "name",
    direction: "ascending",
  });
  const [selected, setSelected] = useState<string[]>(["ada"]);
  const [widths, setWidths] = useState({ name: 182, role: 120, city: 120 });
  const rows = [...people].sort((a, b) => {
    const order = a[sort.column].localeCompare(b[sort.column]);
    return sort.direction === "ascending" ? order : -order;
  });
  const toggle = (id: string, on: boolean) =>
    setSelected((current) => (on ? [...current, id] : current.filter((entry) => entry !== id)));

  return (
    <div className="w-fit max-w-full overflow-x-auto rounded-xl border border-zinc-200 shadow-xs dark:border-zinc-800">
      <Table
        aria-multiselectable="true"
        className="table-fixed border-collapse text-sm text-zinc-950 dark:text-zinc-50 [&_:focus-visible]:-outline-offset-2 [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-zinc-500"
        style={{ width: `calc(8.75rem + ${widths.name + widths.role + widths.city}px)` }}
        onRangeSelect={setSelected}
      >
        <TableCaption className="px-4 py-3 text-left font-semibold">People directory</TableCaption>
        <TableHeader className="border-y border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
          <TableRow>
            <TableColumn className="w-11">
              <span className="sr-only">Selection</span>
            </TableColumn>
            {columns.map((column) => {
              const direction = column === sort.column ? sort.direction : undefined;
              let Icon = ArrowsUpDownIcon;
              if (direction === "ascending") Icon = ArrowUpIcon;
              if (direction === "descending") Icon = ArrowDownIcon;
              return (
                <TableColumn
                  key={column}
                  className="relative cursor-pointer px-2 py-3 text-left font-medium capitalize select-none hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  style={{ width: widths[column] }}
                  sort={direction}
                  onSort={() =>
                    setSort({
                      column,
                      direction: direction === "ascending" ? "descending" : "ascending",
                    })
                  }
                  onResize={(width) =>
                    setWidths((current) => ({
                      ...current,
                      [column]: Math.max(100, Math.min(280, width)),
                    }))
                  }
                >
                  <span className="flex items-center gap-1.5">
                    {column}
                    <Icon
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-zinc-600 dark:text-zinc-400"
                    />
                  </span>
                  <Resizer
                    aria-label={`Resize ${column} column`}
                    className="absolute inset-y-0 right-0 grid w-6 place-items-center after:h-4 after:w-px after:bg-zinc-500 hover:after:bg-zinc-900 data-dragging:after:bg-teal-600 dark:hover:after:bg-zinc-100 dark:data-dragging:after:bg-teal-400"
                    min={100}
                    max={280}
                    size={widths[column]}
                    onClick={(event) => event.stopPropagation()}
                  />
                </TableColumn>
              );
            })}
            <TableColumn className="w-24 text-center font-medium">Actions</TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {rows.map((person) => (
            <TableRow
              key={person.id}
              value={person.id}
              selected={selected.includes(person.id)}
              className="data-selected:bg-zinc-100/70 dark:data-selected:bg-zinc-800/50"
            >
              <TableCell className="px-2">
                <Checkbox
                  aria-label={`Select ${person.name}`}
                  className="group grid size-8 cursor-pointer place-items-center"
                  checked={selected.includes(person.id)}
                  onChange={(on) => toggle(person.id, on)}
                >
                  <span className="grid size-4 place-items-center rounded-sm border border-zinc-500 bg-white shadow-xs group-data-focus-visible:ring-2 group-data-focus-visible:ring-zinc-500 group-data-focus-visible:ring-offset-2 group-data-checked:border-zinc-900 group-data-checked:bg-zinc-900 dark:border-zinc-500 dark:bg-zinc-900 dark:group-data-checked:border-zinc-50 dark:group-data-checked:bg-zinc-50">
                    <CheckIcon
                      aria-hidden="true"
                      className="invisible size-3.5 text-white group-data-checked:visible dark:text-zinc-950"
                    />
                  </span>
                </Checkbox>
              </TableCell>
              <TableRowHeader className="px-2 py-3 text-left font-medium wrap-anywhere">
                <span className="flex items-center gap-2">
                  <Portraits names={[person.name]} />
                  <span>{person.name}</span>
                </span>
              </TableRowHeader>
              <TableCell className="px-2 py-3 wrap-anywhere text-zinc-700 dark:text-zinc-300">
                {person.role}
              </TableCell>
              <TableCell className="px-2 py-3 wrap-anywhere text-zinc-700 dark:text-zinc-300">
                {person.city}
              </TableCell>
              <TableCell>
                <div className="flex justify-center gap-1">
                  <ToggleButton
                    aria-label={`Favorite ${person.name}`}
                    title="Favorite"
                    defaultSelected={person.id === "grace"}
                    className="group grid size-9 place-items-center rounded-md text-zinc-500 hover:bg-zinc-100 data-selected:text-amber-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:data-selected:text-amber-400"
                  >
                    <StarIcon
                      aria-hidden="true"
                      className="size-4 fill-none stroke-current stroke-[1.4] group-data-selected:fill-current"
                    />
                  </ToggleButton>
                  <EditPerson
                    person={person}
                    onSave={(next) =>
                      setPeople((current) =>
                        current.map((item) => (item.id === next.id ? next : item)),
                      )
                    }
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter className="border-t border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
          <TableRow>
            <TableCell className="px-4 py-3" colSpan={5}>
              <span className="flex items-center gap-3">
                {selected.length > 1 && (
                  <Portraits
                    names={people
                      .filter((item) => selected.includes(item.id))
                      .map(({ name }) => name)}
                    size={20}
                  />
                )}
                {selected.length} of {people.length} selected
              </span>
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}
