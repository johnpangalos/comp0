import { createElement, useState, useSyncExternalStore } from "react";

const subscribeNever = () => () => {};
const supportsCustomizableSelect = () =>
  CSS.supports("appearance", "base-select") && "HTMLSelectedContentElement" in window;

export function Example() {
  // Browsers without customizable select drop the button when parsing the server HTML, so render
  // it only once the client knows it is supported; the server snapshot keeps hydration identical.
  const customizable = useSyncExternalStore(
    subscribeNever,
    supportsCustomizableSelect,
    () => false,
  );
  const [submitted, setSubmitted] = useState("");

  return (
    <form
      className="flex w-full max-w-xs flex-col items-start gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(String(new FormData(event.currentTarget).get("delivery") ?? ""));
      }}
    >
      <label className="grid w-full gap-1 text-sm font-medium">
        Delivery speed
        <select
          className="min-h-11 w-full rounded border border-zinc-500 bg-white px-3 py-2 text-base text-zinc-950 outline-teal-600 focus-visible:outline-2 dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-50 dark:outline-teal-400 [&::picker(select)]:rounded-lg [&::picker(select)]:border [&::picker(select)]:border-zinc-400 [&::picker(select)]:bg-white [&::picker(select)]:text-zinc-950 [&::picker(select)]:[appearance:base-select] dark:[&::picker(select)]:border-white/30 dark:[&::picker(select)]:bg-zinc-900 dark:[&::picker(select)]:text-zinc-50 [&_option]:px-3 [&_option]:py-2 [appearance:base-select]"
          defaultValue=""
          name="delivery"
          required
        >
          {customizable && <button type="button">{createElement("selectedcontent")}</button>}
          <option value="">Choose delivery</option>
          <option value="standard">Standard</option>
          <option value="express">Express</option>
        </select>
      </label>
      <button
        type="submit"
        className="rounded bg-teal-700 px-3 py-2 text-sm text-white outline-teal-600 focus-visible:outline-2 dark:bg-teal-400 dark:text-zinc-950"
      >
        Save delivery
      </button>
      <output className="text-sm">{submitted && `Saved: ${submitted}`}</output>
    </form>
  );
}
