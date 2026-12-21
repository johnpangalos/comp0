import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createCollection,
  useCollection,
  useCollectionNavigation,
  type CollectionItem,
} from "./collection.js";

function elements(count: number) {
  const created = Array.from({ length: count }, () => document.createElement("div"));
  document.body.append(...created);
  return created;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("createCollection", () => {
  it("reads registered items back in document order regardless of registration order", () => {
    const [first, second, third] = elements(3);
    const collection = createCollection();
    collection.register({ key: "c", textValue: "Charlie", element: third! });
    collection.register({ key: "a", textValue: "Alpha", element: first! });
    collection.register({ key: "b", textValue: "Bravo", element: second! });

    expect(collection.items().map((item) => item.key)).toEqual(["a", "b", "c"]);
    expect(collection.get("b")?.textValue).toBe("Bravo");
  });

  it("handles dense ordered and shuffled siblings without a comparison sort", () => {
    const list = elements(40);
    const collection = createCollection();
    for (const [i, element] of list.entries()) {
      collection.register({ key: String(i), element, textValue: "" });
    }
    const compare = vi.spyOn(Node.prototype, "compareDocumentPosition");
    try {
      const original = collection.items();
      expect(collection.items()).toBe(original);
      expect(compare).not.toHaveBeenCalled();
      const shuffled = [...list.slice(17), ...list.slice(0, 17)];
      document.body.append(...shuffled);
      const sorted = collection.items();
      expect(compare.mock.calls.length).toBeLessThanOrEqual(1);
      expect(sorted.map((item) => item.element)).toEqual(shuffled);
      expect(original.map((item) => item.element)).toEqual(list);
    } finally {
      compare.mockRestore();
    }
  });

  it("keeps all keys for nested, sparse and shared elements", () => {
    const nodes = elements(20);
    const collection = createCollection();
    const add = (key: string, element: HTMLElement) =>
      collection.register({ key, textValue: key, element });
    add("last", nodes[19]!);
    add("first", nodes[15]!);
    const keys = () => collection.items().map((item) => item.key);
    expect(keys()).toEqual(["first", "last"]);
    add("same", nodes[15]!);
    document.body.prepend(nodes[19]!);
    expect(keys()).toEqual(["last", "first", "same"]);
    nodes[15]!.append(nodes[19]!);
    expect(keys()).toEqual(["first", "same", "last"]);
  });

  it("re-sorts a cached order after elements move without re-registering", () => {
    const [first, second] = elements(2);
    const collection = createCollection();
    collection.register({ key: "a", textValue: "Alpha", element: first! });
    collection.register({ key: "b", textValue: "Bravo", element: second! });
    expect(collection.items().map((item) => item.key)).toEqual(["a", "b"]);

    document.body.prepend(second!);

    expect(collection.items().map((item) => item.key)).toEqual(["b", "a"]);
  });

  it("treats unchanged re-registration as a no-op and reports real changes", () => {
    const [element] = elements(1);
    const collection = createCollection();
    const listener = vi.fn();
    collection.subscribe(listener);

    expect(collection.register({ key: "a", textValue: "Alpha", element: element! })).toBe(true);
    expect(collection.register({ key: "a", textValue: "Alpha", element: element! })).toBe(false);
    expect(
      collection.register({ key: "a", textValue: "Alpha", element: element!, disabled: true }),
    ).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("unregisters items registered with a null element", () => {
    const [element] = elements(1);
    const collection = createCollection();
    collection.register({ key: "a", textValue: "Alpha", element: element! });

    expect(collection.register({ key: "a", textValue: "Alpha", element: null })).toBe(true);
    expect(collection.items()).toEqual([]);
  });

  it("ignores a stale unregister once another element took over the key", () => {
    const [previous, replacement] = elements(2);
    const collection = createCollection();
    collection.register({ key: "a", textValue: "Alpha", element: previous! });
    collection.register({ key: "a", textValue: "Alpha", element: replacement! });

    expect(collection.unregister("a", previous)).toBe(false);
    expect(collection.get("a")?.element).toBe(replacement);
    expect(collection.unregister("a", replacement)).toBe(true);
    expect(collection.get("a")).toBeUndefined();
  });

  it("filters disabled items and stops notifying after unsubscribe", () => {
    const [first, second] = elements(2);
    const collection = createCollection<CollectionItem & { group: string }>();
    const listener = vi.fn();
    const unsubscribe = collection.subscribe(listener);
    collection.register({ key: "a", textValue: "Alpha", element: first!, group: "x" });
    unsubscribe();
    collection.register({
      key: "b",
      textValue: "Bravo",
      element: second!,
      disabled: true,
      group: "x",
    });

    expect(collection.enabledItems().map((item) => item.key)).toEqual(["a"]);
    expect(listener).toHaveBeenCalledOnce();
  });
});

describe("useCollection", () => {
  it("keeps one registry for the component's lifetime", () => {
    const { result, rerender } = renderHook(() => useCollection());
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});

describe("useCollectionNavigation", () => {
  const items = [
    { key: "apple", textValue: "Apple" },
    { key: "banana", textValue: "Banana", disabled: true },
    { key: "blueberry", textValue: "Blueberry" },
    { key: "cherry", textValue: "Cherry" },
  ];

  it("resolves arrow, Home, and End keys by orientation, direction, and looping", () => {
    const { result } = renderHook(() => useCollectionNavigation());
    const navigate = result.current;

    expect(navigate("ArrowDown", items, "apple", { orientation: "vertical" })).toBe("blueberry");
    expect(navigate("ArrowRight", items, "apple", { orientation: "vertical" })).toBeUndefined();
    expect(navigate("End", items, "apple")).toBe("cherry");
    expect(navigate("ArrowDown", items, "cherry")).toBe("cherry");
    expect(navigate("ArrowDown", items, "cherry", { loop: true })).toBe("apple");
    expect(navigate("ArrowLeft", items, "apple", { orientation: "horizontal", dir: "rtl" })).toBe(
      "blueberry",
    );
  });

  it("extends one typeahead buffer across printable keys until it times out", () => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useCollectionNavigation());
      const navigate = result.current;

      expect(navigate("b", items, "apple")).toBe("blueberry");
      expect(navigate("l", items, "apple")).toBe("blueberry");
      vi.advanceTimersByTime(700);
      expect(navigate("c", items, "apple")).toBe("cherry");
      expect(navigate("x", items, "apple", { typeahead: false })).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });
});

it("walks sibling wrappers once and falls back when a wrapper has multiple items", () => {
  const rows = elements(40);
  const collection = createCollection();
  for (const [index, row] of rows.entries()) {
    const element = document.createElement("span");
    row.append(element);
    collection.register({ element, key: String(index), textValue: "" });
  }
  collection.items();
  document.body.append(...rows.slice().reverse());
  const compare = vi.spyOn(Node.prototype, "compareDocumentPosition");
  try {
    const ordered = collection.items();
    expect(compare.mock.calls.length).toBeLessThanOrEqual(1);
    expect(ordered.map((item) => item.element?.parentElement)).toEqual(rows.slice().reverse());
  } finally {
    compare.mockRestore();
  }
  rows[0]!.prepend(rows[39]!.firstElementChild!);
  expect(
    collection
      .items()
      .slice(-2)
      .map((item) => item.key),
  ).toEqual(["39", "0"]);
});

it("recovers nested group order without sorting and keeps enabled items in sync", () => {
  const collection = createCollection();
  const root = document.createElement("div");
  const groups = Array.from({ length: 4 }, (_, g) => {
    const group = document.createElement("div");
    for (let i = 0; i < 6; i += 1) {
      const item = document.createElement("button");
      const key = `${g}-${i}`;
      item.textContent = key;
      group.append(item);
      collection.register({ key, textValue: key, disabled: i % 2 === 1, element: item });
    }
    root.append(group);
    return group;
  });
  document.body.append(root);
  const enabledBefore = collection.enabledItems();
  const keys = (items: CollectionItem[]) => items.map((item) => item.key);
  const ordered = groups.map((group) => Array.from(group.children, (node) => node.textContent));
  expect(keys(enabledBefore)).toEqual(ordered.flat().filter((_, index) => index % 2 === 0));
  for (const group of groups.slice().reverse()) root.append(group);
  const compare = vi.spyOn(Node.prototype, "compareDocumentPosition");
  try {
    expect(keys(collection.items())).toEqual(ordered.slice().reverse().flat());
    // One comparison detects the reorder. The subtree walk does the rest.
    expect(compare.mock.calls.length).toBeLessThanOrEqual(1);
  } finally {
    compare.mockRestore();
  }
  const enabledAfterReorder = collection.enabledItems();
  enabledAfterReorder.shift();
  expect(collection.enabledItems()[0]?.key).toBe("3-0");
  const firstEl = groups[3]!.firstElementChild as HTMLElement;
  collection.register({ key: "3-0", textValue: "3-0", disabled: true, element: firstEl });
  expect(collection.enabledItems()[0]?.key).toBe("3-2");
  root.remove();
});
