import { useState } from "react";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { expectNoAxeViolations } from "../test/axe.js";
import { setup } from "../test/render.js";
import {
  AlertDialog,
  AlertDialogContent,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "./index.js";

afterEach(cleanup);

describe("title, description and close parts", () => {
  it("names and describes an alert dialog, even through a wrapper component", async () => {
    function Message() {
      return <DialogDescription>This cannot be undone.</DialogDescription>;
    }
    const { user, getByRole } = setup(
      <AlertDialog>
        <DialogTrigger>Delete</DialogTrigger>
        <AlertDialogContent>
          <DialogTitle>Delete this draft?</DialogTitle>
          <Message />
          <DialogClose>Cancel</DialogClose>
        </AlertDialogContent>
      </AlertDialog>,
    );
    const trigger = getByRole("button", { name: "Delete" });
    await user.click(trigger);
    const dialog = getByRole("alertdialog", {
      name: "Delete this draft?",
      description: "This cannot be undone.",
    });
    await expectNoAxeViolations(document.body);
    await user.click(getByRole("button", { name: "Cancel" }));
    expect((dialog as HTMLDialogElement).open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("names, describes and closes a drawer", async () => {
    const { user, getByRole, queryByRole } = setup(
      <Drawer>
        <DrawerTrigger>Settings</DrawerTrigger>
        <DrawerContent>
          <DrawerTitle>Preferences</DrawerTitle>
          <DrawerDescription>Saved on this device.</DrawerDescription>
          <DrawerClose>Done</DrawerClose>
        </DrawerContent>
      </Drawer>,
    );
    await user.click(getByRole("button", { name: "Settings" }));
    getByRole("dialog", { name: "Preferences", description: "Saved on this device." });
    await user.click(getByRole("button", { name: "Done" }));
    expect(queryByRole("dialog")).toBeNull();
  });

  it.each([false, true])(
    "submits its form as a styled submit button (unmountOnClose: %s)",
    async (unmountOnClose) => {
      const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
      const { getByRole, queryByRole } = setup(
        <Dialog defaultOpen>
          <DialogContent aria-label="Rename" unmountOnClose={unmountOnClose}>
            <form onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
              <DialogClose as={Button} type="submit">
                Save
              </DialogClose>
            </form>
          </DialogContent>
        </Dialog>,
      );
      await userEvent.click(getByRole("button", { name: "Save" }));
      expect(onSubmit).toHaveBeenCalledOnce();
      expect(queryByRole("dialog")).toBeNull();
    },
  );

  it("names a popover and returns focus to its trigger on close", async () => {
    const { user, getByRole, queryByRole } = setup(
      <Popover>
        <PopoverTrigger>Filter</PopoverTrigger>
        <PopoverContent>
          <PopoverTitle>Filters</PopoverTitle>
          <PopoverDescription>Narrow the list.</PopoverDescription>
          <PopoverClose>Apply</PopoverClose>
        </PopoverContent>
      </Popover>,
    );
    const trigger = getByRole("button", { name: "Filter" });
    await user.click(trigger);
    getByRole("dialog", { name: "Filters", description: "Narrow the list." });
    await expectNoAxeViolations(document.body);
    await user.click(getByRole("button", { name: "Apply" }));
    expect(queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("keeps the consumer's own label and lets a close handler veto", async () => {
    const { getByRole, user } = setup(
      <Dialog defaultOpen>
        <DialogContent aria-label="Own name">
          <DialogTitle>Title</DialogTitle>
          <DialogClose onClick={(event) => event.preventDefault()}>Close</DialogClose>
        </DialogContent>
      </Dialog>,
    );
    const dialog = getByRole("dialog", { name: "Own name" }) as HTMLDialogElement;
    await user.click(getByRole("button", { name: "Close" }));
    expect(dialog.open).toBe(true);
  });

  it("warns about a modal that opens without a name", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    setup(
      <Drawer defaultOpen>
        <DrawerContent>Unnamed</DrawerContent>
      </Drawer>,
    );
    expect(error).toHaveBeenCalledWith(expect.stringContaining("without an accessible name"));
    error.mockRestore();
  });
});

describe("unmountOnClose", () => {
  function Counter() {
    const [count, setCount] = useState(0);
    return (
      <button type="button" onClick={() => setCount(count + 1)}>
        Count {count}
      </button>
    );
  }

  it("mounts dialog content on open and starts fresh each time", async () => {
    const { user, getByRole, queryByText } = setup(
      <Dialog>
        <DialogTrigger>Edit</DialogTrigger>
        <DialogContent unmountOnClose>
          <DialogTitle>Edit profile</DialogTitle>
          <Counter />
          <DialogClose>Close</DialogClose>
        </DialogContent>
      </Dialog>,
    );
    expect(queryByText("Edit profile")).toBeNull();
    await user.click(getByRole("button", { name: "Edit" }));
    getByRole("dialog", { name: "Edit profile" });
    await user.click(getByRole("button", { name: "Count 0" }));
    getByRole("button", { name: "Count 1" });
    await user.click(getByRole("button", { name: "Close" }));
    await vi.waitFor(() => expect(queryByText("Edit profile")).toBeNull());
    await user.click(getByRole("button", { name: "Edit" }));
    getByRole("button", { name: "Count 0" });
  });

  it("keeps popover content until its exit transition ends", async () => {
    const { user, getByRole, queryByText } = setup(
      <Popover>
        <style>{`.fade { transition: opacity 200ms, display 200ms allow-discrete, overlay 200ms allow-discrete; }
          .fade:not(:popover-open) { opacity: 0; }`}</style>
        <PopoverTrigger>Filter</PopoverTrigger>
        <PopoverContent className="fade" unmountOnClose>
          <PopoverTitle>Filters</PopoverTitle>
          <input aria-label="Search" />
          <PopoverClose>Close</PopoverClose>
        </PopoverContent>
      </Popover>,
    );
    await user.click(getByRole("button", { name: "Filter" }));
    expect(document.activeElement).toBe(getByRole("textbox", { name: "Search" }));
    await user.click(getByRole("button", { name: "Close" }));
    expect(queryByText("Filters")).not.toBeNull();
    await vi.waitFor(() => expect(queryByText("Filters")).toBeNull());
  });
});
