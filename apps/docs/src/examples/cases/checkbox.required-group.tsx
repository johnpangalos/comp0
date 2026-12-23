import { useState } from "react";
import { Checkbox, CheckboxGroup, FieldError, Status } from "@comp0/react";

const topics = [
  { value: "news", label: "Product news" },
  { value: "events", label: "Events" },
];

export function Example() {
  const [invalid, setInvalid] = useState(false);
  const [submitted, setSubmitted] = useState<string[]>([]);

  return (
    <form
      className="flex w-full max-w-xs flex-col items-start gap-3"
      onInvalid={() => setInvalid(true)}
      onSubmit={(event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget).getAll("topics");
        setSubmitted(
          topics.filter(({ value }) => values.includes(value)).map(({ label }) => label),
        );
      }}
    >
      <CheckboxGroup
        name="topics"
        required
        invalid={invalid}
        onChange={(values) => {
          if (values.length > 0) setInvalid(false);
          setSubmitted([]);
        }}
        className="flex flex-col gap-1"
      >
        <legend className="mb-1 text-sm font-medium">Topics (choose at least one)</legend>
        {topics.map(({ value, label }) => (
          <Checkbox
            key={value}
            value={value}
            className="group flex min-h-7 items-center gap-2 rounded px-1 text-base text-zinc-800 data-checked:bg-teal-50 data-checked:text-teal-950 sm:text-sm dark:text-zinc-100 dark:data-checked:bg-teal-950/40 dark:data-checked:text-teal-400"
          >
            <span
              aria-hidden="true"
              className="grid size-5 shrink-0 place-items-center rounded-sm border border-zinc-500 bg-white text-teal-950 ring-2 ring-transparent group-data-focus-visible:ring-teal-600 dark:border-zinc-500 dark:bg-zinc-900 dark:text-teal-100 dark:group-data-focus-visible:ring-teal-400"
            >
              <span className="invisible group-data-checked:visible">✓</span>
            </span>
            {label}
          </Checkbox>
        ))}
        <FieldError className="text-sm text-red-700 dark:text-red-300">
          Choose at least one topic.
        </FieldError>
      </CheckboxGroup>
      <button
        type="submit"
        className="rounded bg-teal-700 px-3 py-2 text-sm text-white outline-teal-600 focus-visible:outline-2 dark:bg-teal-400 dark:text-zinc-950"
      >
        Save topics
      </button>
      <Status className="text-sm">
        {submitted.length > 0 && `Saved: ${submitted.join(", ")}`}
      </Status>
    </form>
  );
}
