import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { setup } from "../../test/render.js";
import { Button, FieldError, Input, Label, TextArea, TextField } from "../index.js";

afterEach(cleanup);

function SignUp({ onSubmit }: { onSubmit: () => void }) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <TextField required validate="native">
        <Label>Email</Label>
        <Input name="email" type="email" />
        <FieldError />
      </TextField>
      <TextField required validate="native">
        <Label>Reason</Label>
        <TextArea name="reason" />
        <FieldError>Tell us why.</FieldError>
      </TextField>
      <Button type="submit">Send</Button>
      <Button type="reset">Reset</Button>
    </form>
  );
}

describe('TextField validate="native"', () => {
  it("shows the browser's message, focuses the first invalid control and clears on a fix", async () => {
    const onSubmit = vi.fn();
    const { user, getByRole, getByText } = setup(<SignUp onSubmit={onSubmit} />);
    const email = getByRole("textbox", { name: "Email" }) as HTMLInputElement;
    const reason = getByRole("textbox", { name: "Reason" });
    expect(email.getAttribute("aria-invalid")).toBeNull();

    await user.click(getByRole("button", { name: "Send" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(email);
    expect(email.getAttribute("aria-invalid")).toBe("true");
    const message = document.getElementById(email.getAttribute("aria-describedby")!)!;
    expect(message.textContent).toBe(email.validationMessage);
    expect(message.textContent).not.toBe("");
    // Own children win over the browser's message.
    expect(reason.getAttribute("aria-describedby")).toBe(getByText("Tell us why.").id);
    await expectNoAxeViolations(document.body);

    // The message follows the value: missing, then malformed, then gone.
    await user.type(email, "ada");
    expect(message.textContent).toBe(email.validationMessage);
    await user.type(email, "@example.com");
    expect(email.getAttribute("aria-invalid")).toBeNull();
    expect(message.isConnected).toBe(false);

    await user.type(reason, "Curious");
    await user.click(getByRole("button", { name: "Send" }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("clears the error on a form reset", async () => {
    const { user, getByRole } = setup(<SignUp onSubmit={() => undefined} />);
    const email = getByRole("textbox", { name: "Email" });
    await user.click(getByRole("button", { name: "Send" }));
    await user.click(getByRole("button", { name: "Reset" }));
    await vi.waitFor(() => expect(email.getAttribute("aria-invalid")).toBeNull());
  });
});
