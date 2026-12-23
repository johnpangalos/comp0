/* oxlint-disable comp0/no-synthetic-events -- this suite runs on fake timers, which deadlock userEvent's internal delays. */
import { act, useRef, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireClick, render } from "../../test/render.js";
import { Toast } from "./Toast.js";
import { ToastClose } from "./ToastClose.js";
import { ToastProvider } from "./ToastProvider.js";
import { ToastRegion } from "./ToastRegion.js";
import { useToast } from "./useToast.js";
import { type ToastOptions } from "./toast-shared.js";

function NotifyButton({
  content,
  options,
}: {
  content: ReactNode;
  options?: ToastOptions | undefined;
}) {
  const { notify } = useToast();
  return (
    <button type="button" data-testid="notify" onClick={() => notify(content, options)}>
      Notify
    </button>
  );
}

function App({
  content = "Saved",
  forceMount,
  options,
}: {
  content?: ReactNode | undefined;
  forceMount?: boolean | undefined;
  options?: ToastOptions | undefined;
}) {
  return (
    <ToastProvider>
      <NotifyButton content={content} options={options} />
      <ToastRegion forceMount={forceMount}>
        {(toast) => (
          <Toast toast={toast}>
            {toast.content}
            <ToastClose />
          </Toast>
        )}
      </ToastRegion>
    </ToastProvider>
  );
}

function notifyButton(container: HTMLElement) {
  return container.querySelector<HTMLButtonElement>('[data-testid="notify"]')!;
}

// React synthesizes onPointerEnter and onPointerLeave from pointerover and
// pointerout crossings, so hover simulation dispatches those primitives.
function hoverStart(element: Element) {
  act(() => {
    element.dispatchEvent(new MouseEvent("pointerover", { bubbles: true }));
  });
}

function hoverEnd(element: Element) {
  act(() => {
    element.dispatchEvent(
      new MouseEvent("pointerout", { bubbles: true, relatedTarget: document.body }),
    );
  });
}

describe("toast composition", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the region only while toasts exist, with role and label wired", () => {
    const { container } = render(<App />);
    expect(document.querySelector("[role='region']")).toBeNull();

    fireClick(notifyButton(container));

    const region = document.querySelector("[role='region']")!;
    expect(region.getAttribute("aria-label")).toBe("Notifications");
    expect(region.getAttribute("popover")).toBe("manual");
    const status = region.querySelector("[role='status']")!;
    expect(status.textContent).toContain("Saved");
    expect(status.getAttribute("data-kind")).toBe("status");
  });

  it("keeps an empty region rendered with forceMount", () => {
    render(<App forceMount />);
    expect(document.querySelector("[role='region']")).not.toBeNull();
  });

  it("renders kind alert as role=alert", () => {
    const { container } = render(<App content="Offline" options={{ kind: "alert" }} />);
    fireClick(notifyButton(container));

    const alert = document.querySelector("[role='alert']")!;
    expect(alert.textContent).toContain("Offline");
    expect(alert.getAttribute("data-kind")).toBe("alert");
  });

  it("auto-dismisses after the default timeout", () => {
    const { container } = render(<App />);
    fireClick(notifyButton(container));
    expect(document.querySelector("[role='status']")).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(5999);
    });
    expect(document.querySelector("[role='status']")).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(document.querySelector("[role='status']")).toBeNull();
    expect(document.querySelector("[role='region']")).toBeNull();
  });

  it("keeps timeout null toasts until dismissed", () => {
    const { container } = render(<App options={{ timeout: null }} />);
    fireClick(notifyButton(container));

    act(() => {
      vi.advanceTimersByTime(600_000);
    });
    expect(document.querySelector("[role='status']")).not.toBeNull();

    fireClick(document.querySelector("[data-comp0='toast-close']")!);
    expect(document.querySelector("[role='status']")).toBeNull();
  });

  it("pauses the remaining time while hovered and resumes on leave", () => {
    const { container } = render(<App />);
    fireClick(notifyButton(container));
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    const region = document.querySelector("[role='region']")!;
    hoverStart(region);
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(document.querySelector("[role='status']")).not.toBeNull();

    hoverEnd(region);
    act(() => {
      vi.advanceTimersByTime(4999);
    });
    expect(document.querySelector("[role='status']")).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(document.querySelector("[role='status']")).toBeNull();
  });

  it("pauses while the region contains focus", () => {
    const { container } = render(<App />);
    fireClick(notifyButton(container));

    const dismiss = document.querySelector<HTMLButtonElement>("[data-comp0='toast-close']")!;
    act(() => {
      dismiss.focus();
    });
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(document.querySelector("[role='status']")).not.toBeNull();

    act(() => {
      dismiss.blur();
    });
    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(document.querySelector("[role='status']")).toBeNull();
  });

  it("releases a hover pause when dismissing the last toast", () => {
    const { container } = render(<App options={{ timeout: 100 }} />);
    fireClick(notifyButton(container));
    const region = document.querySelector("[role='region']")!;
    hoverStart(region);
    fireClick(region.querySelector("[data-comp0='toast-close']")!);

    fireClick(notifyButton(container));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(document.querySelector("[role='status']")).toBeNull();
  });

  it("releases a focus pause when dismissing the last toast", () => {
    const { container } = render(<App options={{ timeout: 100 }} />);
    fireClick(notifyButton(container));
    const dismiss = document.querySelector<HTMLButtonElement>("[data-comp0='toast-close']")!;
    act(() => dismiss.focus());
    fireClick(dismiss);

    fireClick(notifyButton(container));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(document.querySelector("[role='status']")).toBeNull();
  });

  it("throws a clear error when useToast is used outside ToastProvider", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    function Bare() {
      useToast();
      return null;
    }
    expect(() => render(<Bare />)).toThrow("useToast must be rendered inside ToastProvider.");
    errorSpy.mockRestore();
  });
});

describe("useToast update", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  function Upload({ options }: { options?: ToastOptions | undefined }) {
    const { dismiss, notify, update } = useToast();
    const id = useRef("");
    return (
      <>
        <button
          type="button"
          onClick={() => {
            id.current = notify("Uploading", { timeout: null });
          }}
        >
          Start
        </button>
        <button type="button" onClick={() => update(id.current, "Uploaded", options)}>
          Finish
        </button>
        <button type="button" onClick={() => dismiss(id.current)}>
          Dismiss
        </button>
      </>
    );
  }

  function setupUpload(options?: ToastOptions) {
    const view = render(
      <ToastProvider>
        <Upload options={options} />
        <ToastRegion>{(toast) => <Toast toast={toast} />}</ToastRegion>
      </ToastProvider>,
    );
    const press = (name: string) =>
      fireClick(
        [...view.container.querySelectorAll("button")].find((b) => b.textContent === name)!,
      );
    const toast = () => document.querySelector<HTMLElement>('[data-comp0="toast"]');
    return { press, toast };
  }

  it("changes the toast in place and starts the new timeout", () => {
    const { press, toast } = setupUpload({ kind: "alert", timeout: 1000 });
    press("Start");
    const element = toast();
    act(() => vi.advanceTimersByTime(60_000));
    expect(toast()?.textContent).toBe("Uploading");
    press("Finish");
    expect(toast()).toBe(element);
    expect(toast()?.textContent).toBe("Uploaded");
    expect(toast()?.getAttribute("role")).toBe("alert");
    act(() => vi.advanceTimersByTime(999));
    expect(toast()).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(toast()).toBeNull();
  });

  it("keeps the options it is not given", () => {
    const { press, toast } = setupUpload();
    press("Start");
    press("Finish");
    expect(toast()?.getAttribute("role")).toBe("status");
    act(() => vi.advanceTimersByTime(60_000));
    expect(toast()?.textContent).toBe("Uploaded");
  });

  it("holds a new timeout while the pointer is over the region", () => {
    const { press, toast } = setupUpload({ timeout: 1000 });
    press("Start");
    const region = document.querySelector('[data-comp0="toast-region"]')!;
    hoverStart(region);
    press("Finish");
    act(() => vi.advanceTimersByTime(5000));
    expect(toast()?.textContent).toBe("Uploaded");
    hoverEnd(region);
    act(() => vi.advanceTimersByTime(1000));
    expect(toast()).toBeNull();
  });

  it("does nothing for a toast that is already gone", () => {
    const { press, toast } = setupUpload({ timeout: 1000 });
    press("Start");
    press("Dismiss");
    press("Finish");
    expect(toast()).toBeNull();
    act(() => vi.advanceTimersByTime(5000));
    expect(toast()).toBeNull();
  });
});
