import { describe, expect, it, vi } from "vitest";
import { createRef, type ReactElement, useEffect, useRef, useState } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import {
  type ControllableStateControls,
  composeRefs,
  dataAttr,
  getRovingFocusTarget,
  mergeProps,
  sortByDocumentPosition,
  useControllableState,
  useComposedRefs,
  useFocusRing,
  useTypeaheadSearch,
} from "./index.js";
import { findTypeaheadMatch } from "./typeahead.js";

function render(element: ReactElement) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  act(() => {
    root.render(element);
  });
  return {
    container,
    unmount() {
      act(() => {
        root.unmount();
      });
      container.remove();
    },
  };
}

describe("shared utilities", () => {
  it("merges classes, styles, and event handlers", () => {
    const first = vi.fn();
    const second = vi.fn();
    const props = mergeProps(
      { className: "a", style: { color: "red" }, onClick: first },
      { className: "b", style: { background: "blue" }, onClick: second },
    );

    props.onClick({ defaultPrevented: false });

    expect(props.className).toBe("a b");
    expect(props.style).toEqual({ color: "red", background: "blue" });
    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();
  });

  it("stops later handlers once an earlier one prevents default", () => {
    const later = vi.fn();
    const props = mergeProps(
      {
        onClick: (event: { defaultPrevented?: boolean }) =>
          Object.assign(event, { defaultPrevented: true }),
      },
      { onClick: later },
    );

    props.onClick({ defaultPrevented: false });

    expect(later).not.toHaveBeenCalled();
  });

  it("composes refs and skips undefined values", () => {
    const objectRef = createRef<HTMLButtonElement>();
    const callbackRef = vi.fn();
    const props = mergeProps(
      { ref: objectRef, title: "kept" },
      { ref: callbackRef, title: undefined as string | undefined },
    );
    const element = document.createElement("button");

    (props.ref as (value: HTMLButtonElement | null) => void)(element);

    expect(props.title).toBe("kept");
    expect(objectRef.current).toBe(element);
    expect(callbackRef).toHaveBeenCalledWith(element);
  });

  it("composes callback and object refs", () => {
    const objectRef = createRef<HTMLButtonElement>();
    const callbackRef = vi.fn();
    const ref = composeRefs(objectRef, callbackRef);
    const element = document.createElement("button");

    ref(element);

    expect(objectRef.current).toBe(element);
    expect(callbackRef).toHaveBeenCalledWith(element);
  });

  it("preserves callback ref cleanups", () => {
    const objectRef = createRef<HTMLButtonElement>();
    const cleanup = vi.fn();
    const callbackRef = vi.fn(() => cleanup);
    const ref = composeRefs(objectRef, callbackRef);
    const element = document.createElement("button");

    const composedCleanup = ref(element);
    if (typeof composedCleanup === "function") composedCleanup();

    expect(cleanup).toHaveBeenCalledOnce();
    expect(callbackRef).toHaveBeenCalledTimes(1);
    expect(objectRef.current).toBeNull();
  });

  it("keeps unchanged ref cleanups attached across updates and renews them for a replacement", () => {
    const cleanup = vi.fn();
    const attach = vi.fn(() => cleanup);
    function Example() {
      const [version, setVersion] = useState(0);
      const ref = useComposedRefs<HTMLButtonElement>(attach);
      return (
        <button key={Math.floor(version / 2)} ref={ref} onClick={() => setVersion(version + 1)}>
          {version}
        </button>
      );
    }
    const result = render(<Example />);
    const button = result.container.querySelector("button")!;
    act(() => button.click());
    expect(attach).toHaveBeenCalledOnce();
    expect(cleanup).not.toHaveBeenCalled();
    act(() => button.click());
    expect(attach).toHaveBeenCalledTimes(2);
    expect(cleanup).toHaveBeenCalledOnce();
    result.unmount();
    expect(cleanup).toHaveBeenCalledTimes(2);
  });

  it("updates changing refs without remounting the element", () => {
    const firstCleanup = vi.fn();
    const secondCleanup = vi.fn();
    let assignedElement: HTMLButtonElement | null = null;
    const firstRef = vi.fn((element: HTMLButtonElement | null) => {
      assignedElement = element;
      return () => {
        firstCleanup();
        assignedElement = null;
      };
    });
    const secondRef = vi.fn((element: HTMLButtonElement | null) => {
      assignedElement = element;
      return () => {
        secondCleanup();
        assignedElement = null;
      };
    });

    function Example() {
      const [alternate, setAlternate] = useState(false);
      const elementRef = useRef<HTMLButtonElement>(null);
      const ref = useComposedRefs(elementRef, alternate ? secondRef : firstRef);
      return (
        <>
          <button ref={ref}>Example</button>
          <button type="button" onClick={() => setAlternate(true)}>
            Change ref
          </button>
        </>
      );
    }

    const result = render(<Example />);
    const [element, changeRef] = result.container.querySelectorAll("button");
    expect(firstRef).toHaveBeenCalledWith(element);

    act(() => changeRef?.click());

    expect(firstCleanup).toHaveBeenCalledOnce();
    expect(secondRef).toHaveBeenCalledWith(element);
    expect(assignedElement).toBe(element);

    result.unmount();
    expect(secondCleanup).toHaveBeenCalledOnce();
    expect(assignedElement).toBeNull();
  });

  it("creates presence-based data attributes", () => {
    expect(dataAttr(true)).toBe("");
    expect(dataAttr(false)).toBeUndefined();
  });
});

describe("state utilities", () => {
  it("supports uncontrolled state", () => {
    function Counter() {
      const [value, setValue] = useControllableState({ defaultValue: 0 });
      return (
        <button type="button" onClick={() => setValue((current) => current + 1)}>
          {value}
        </button>
      );
    }

    const { container } = render(<Counter />);
    const button = container.querySelector("button");

    act(() => {
      button?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(button?.textContent).toBe("1");
  });

  it("composes sequential uncontrolled functional updates", () => {
    function Counter() {
      const [value, setValue] = useControllableState({ defaultValue: 0 });
      return (
        <button
          type="button"
          onClick={() => {
            setValue((current) => current + 1);
            setValue((current) => current + 1);
          }}
        >
          {value}
        </button>
      );
    }

    const { container } = render(<Counter />);
    const button = container.querySelector("button");
    act(() => button?.click());
    expect(button?.textContent).toBe("2");
  });

  it("keeps the controllable state setter stable across value changes", () => {
    const setters: Array<(next: number | ((current: number) => number)) => void> = [];
    function Counter() {
      const [value, setValue] = useControllableState({ defaultValue: 0 });
      setters.push(setValue);
      return <button onClick={() => setValue(value + 1)}>{value}</button>;
    }

    const { container } = render(<Counter />);
    act(() => container.querySelector("button")?.click());

    expect(setters.at(-1)).toBe(setters[0]);
  });

  it("composes controlled functional update proposals", () => {
    const changed = vi.fn();
    function Counter() {
      const [value, setValue] = useControllableState({
        value: 0,
        defaultValue: 0,
        onChange: changed,
      });
      return (
        <button
          type="button"
          onClick={() => {
            setValue((current) => current + 1);
            setValue((current) => current + 1);
          }}
        >
          {value}
        </button>
      );
    }

    const { container } = render(<Counter />);
    const button = container.querySelector("button");
    act(() => button?.click());
    expect(button?.textContent).toBe("0");
    expect(changed.mock.calls).toEqual([[1], [2]]);
  });

  it("lets a controlled owner reject a value and receive the same proposal again", async () => {
    const changed = vi.fn();
    function Counter() {
      const [value, setValue] = useControllableState({
        value: false,
        defaultValue: false,
        onChange: changed,
      });
      return (
        <button type="button" onClick={() => setValue(true)}>
          {String(value)}
        </button>
      );
    }

    const { container } = render(<Counter />);
    const button = container.querySelector("button");
    await act(async () => button?.click());
    await act(async () => button?.click());
    expect(button?.textContent).toBe("false");
    expect(changed.mock.calls).toEqual([[true], [true]]);
  });

  it("keeps controlled state external", () => {
    const changed = vi.fn();

    function Controlled() {
      const [outer, setOuter] = useState("a");
      const [value, setValue] = useControllableState({
        value: outer,
        defaultValue: "x",
        onChange: changed,
      });

      useEffect(() => {
        setOuter("b");
      }, []);

      return (
        <button type="button" onClick={() => setValue("c")}>
          {value}
        </button>
      );
    }

    const { container } = render(<Controlled />);
    const button = container.querySelector("button");

    expect(button?.textContent).toBe("b");
    act(() => {
      button?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(button?.textContent).toBe("b");
    expect(changed).toHaveBeenCalledWith("c");
  });

  it("resets and restores uncontrolled state without notifying onChange", () => {
    const changed = vi.fn();
    const seen: ControllableStateControls<number>[] = [];
    function Counter() {
      const [value, setValue, stateControls] = useControllableState({
        defaultValue: 1,
        onChange: changed,
      });
      seen.push(stateControls);
      return <button onClick={() => setValue(value + 1)}>{value}</button>;
    }

    const { container } = render(<Counter />);
    const button = container.querySelector("button");
    act(() => button?.click());
    expect(button?.textContent).toBe("2");
    expect(seen.at(-1)?.controlled).toBe(false);

    act(() => seen.at(-1)?.reset());
    expect(button?.textContent).toBe("1");
    act(() => seen.at(-1)?.restore(7));
    expect(button?.textContent).toBe("7");
    expect(changed.mock.calls).toEqual([[2]]);
  });

  it("ignores reset and restore while controlled", () => {
    const seen: ControllableStateControls<number>[] = [];
    function Counter() {
      const [value, , stateControls] = useControllableState({ value: 4, defaultValue: 1 });
      seen.push(stateControls);
      return <output>{value}</output>;
    }

    const { container } = render(<Counter />);
    act(() => {
      seen.at(-1)?.reset();
      seen.at(-1)?.restore(9);
    });
    expect(seen.at(-1)?.controlled).toBe(true);
    expect(container.querySelector("output")?.textContent).toBe("4");
  });
});

describe("focus navigation primitives", () => {
  it("keeps logical collection keys separate from DOM ids", () => {
    const first = document.createElement("div");
    const second = document.createElement("div");
    document.body.append(first, second);

    const items = sortByDocumentPosition([
      { key: 2, id: "option-second", value: "second", textValue: "Second", element: second },
      { key: 1, id: "option-first", value: "first", textValue: "First", element: first },
    ]);

    expect(items.map((item) => item.key)).toEqual([1, 2]);
    expect(items.map((item) => item.id)).toEqual(["option-first", "option-second"]);
    first.remove();
    second.remove();
  });

  it("finds roving focus targets by orientation", () => {
    const items = [{ key: "one" }, { key: "two", disabled: true }, { key: "three" }];

    expect(getRovingFocusTarget(items, "one", "ArrowDown", { orientation: "vertical" })).toBe(
      "three",
    );
    expect(getRovingFocusTarget(items, "one", "End")).toBe("three");
    expect(getRovingFocusTarget(items, "three", "ArrowDown", { loop: true })).toBe("one");
  });

  it("finds typeahead matches after the current item", () => {
    const items = [
      { key: "alpha", textValue: "Alpha" },
      { key: "apricot", textValue: "Apricot" },
      { key: "banana", textValue: "Banana" },
    ];

    expect(findTypeaheadMatch(items, "a", "alpha")).toBe("apricot");
    expect(findTypeaheadMatch(items, "ban", "alpha")).toBe("banana");
  });

  it("enters roving focus at the directional edge when the current item is absent or disabled", () => {
    const items = [{ key: "one" }, { key: "two", disabled: true }, { key: "three" }];

    expect(getRovingFocusTarget(items, undefined, "ArrowDown")).toBe("one");
    expect(getRovingFocusTarget(items, "removed", "ArrowUp")).toBe("three");
    expect(getRovingFocusTarget(items, "two", "ArrowDown")).toBe("one");
    expect(getRovingFocusTarget(items, undefined, "ArrowRight", { dir: "rtl" })).toBe("three");
  });

  it("cancels pending typeahead resets when their consumer unmounts", () => {
    vi.useFakeTimers();
    function Typeahead() {
      const search = useTypeaheadSearch();
      return (
        <button
          type="button"
          onClick={() => {
            search("a");
          }}
        >
          Search
        </button>
      );
    }

    try {
      const result = render(<Typeahead />);
      act(() => result.container.querySelector("button")?.click());
      expect(vi.getTimerCount()).toBe(1);

      result.unmount();

      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("useFocusRing", () => {
  it("subscribes lazily to the focused element's document and cleans up listeners", () => {
    function Focusable() {
      const { focusProps, isFocusVisible } = useFocusRing<HTMLButtonElement>();
      return (
        <button type="button" {...focusProps} data-focus-visible={dataAttr(isFocusVisible)}>
          Focus
        </button>
      );
    }

    const { container, unmount } = render(<Focusable />);
    const button = container.querySelector("button");
    const addListener = vi.spyOn(document, "addEventListener");
    const removeListener = vi.spyOn(document, "removeEventListener");

    expect(addListener).not.toHaveBeenCalledWith("keydown", expect.any(Function), true);

    act(() => {
      button?.focus();
    });

    expect(addListener).toHaveBeenCalledWith("keydown", expect.any(Function), true);
    expect(addListener).toHaveBeenCalledWith("pointerdown", expect.any(Function), true);

    act(() => {
      document.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Tab" }));
    });

    expect(button?.getAttribute("data-focus-visible")).toBe("");

    act(() => {
      button?.blur();
    });

    expect(removeListener).toHaveBeenCalledWith("keydown", expect.any(Function), true);
    expect(removeListener).toHaveBeenCalledWith("pointerdown", expect.any(Function), true);
    unmount();
  });
});

it("checks visibility only up to the next enabled target, including after wrapping", () => {
  const items = [
    { key: "a" },
    { key: "b", disabled: true },
    { key: "c" },
    { key: "d" },
    { key: "e" },
  ];
  const isVisible = vi.fn((item: { key: string }) => item.key !== "c");
  const options = { isVisible, loop: true };
  expect(getRovingFocusTarget(items, "a", "ArrowDown", options)).toBe("d");
  expect(isVisible.mock.calls.map(([item]) => item.key)).toEqual(["a", "c", "d"]);
  expect(getRovingFocusTarget(items, "e", "ArrowDown", options)).toBe("a");
  expect(getRovingFocusTarget(items, "c", "ArrowUp", options)).toBe("e");
});
