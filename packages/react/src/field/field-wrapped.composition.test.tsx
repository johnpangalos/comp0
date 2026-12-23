import { act, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { setup } from "../../test/render.js";
import {
  CharacterCount,
  Description,
  FieldError,
  Input,
  Label,
  NumberField,
  NumberFieldInput,
  TextField,
  useField,
} from "../index.js";

function Help() {
  return <Description>Only used for receipts.</Description>;
}

function Problem() {
  return <FieldError>Enter an email.</FieldError>;
}

const described = (element: HTMLElement) =>
  (element.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent);

describe("field parts inside consumer components", () => {
  it("links a wrapped description and error, and unlinks them when they leave", async () => {
    function Example() {
      const [invalid, setInvalid] = useState(true);
      const [help, setHelp] = useState(true);
      return (
        <>
          <TextField invalid={invalid} defaultValue="">
            <Label>Email</Label>
            <Input />
            {help && <Help />}
            <Problem />
            <Count />
          </TextField>
          <button onClick={() => setInvalid(false)}>Fix</button>
          <button onClick={() => setHelp(false)}>Hide help</button>
        </>
      );
    }
    function Count() {
      return <CharacterCount maxLength={5} />;
    }
    const { user, getByRole } = setup(<Example />);
    const input = getByRole("textbox", { name: "Email" });
    expect(described(input)).toEqual([
      "Only used for receipts.",
      "Enter an email.",
      "5 characters remaining",
    ]);
    await user.click(getByRole("button", { name: "Fix" }));
    expect(described(input)).toEqual(["Only used for receipts.", "5 characters remaining"]);
    await user.click(getByRole("button", { name: "Hide help" }));
    expect(described(input)).toEqual(["5 characters remaining"]);
  });

  it("covers the other field roots", () => {
    const { getByRole } = setup(
      <NumberField defaultValue={1}>
        <Label>Seats</Label>
        <NumberFieldInput />
        <Help />
      </NumberField>,
    );
    expect(described(getByRole("spinbutton"))).toEqual(["Only used for receipts."]);
  });

  it("still links parts written in the root's JSX in server HTML", () => {
    const html = renderToString(
      <TextField id="email">
        <Input />
        <Description>Help</Description>
      </TextField>,
    );
    expect(html).toContain('aria-describedby="email-description"');
  });
});

describe("useField", () => {
  function Editor() {
    const { controlProps, invalid, setValue, value } = useField();
    const { required, ...button } = controlProps;
    return (
      <button
        {...button}
        type="button"
        data-required={required ? "" : undefined}
        data-invalid={invalid ? "" : undefined}
        onClick={() => setValue("written")}
      >
        {value}
      </button>
    );
  }

  it("connects a foreign control to the field's name, help, state and value", () => {
    const { getByRole } = setup(
      <TextField required invalid defaultValue="draft">
        <Label>Notes</Label>
        <Editor />
        <Help />
      </TextField>,
    );
    const editor = getByRole("button", { name: "Notes" });
    expect(described(editor)).toEqual(["Only used for receipts."]);
    expect(editor.hasAttribute("data-required")).toBe(true);
    expect(editor.getAttribute("aria-invalid")).toBe("true");
    act(() => editor.click());
    expect(editor.textContent).toBe("written");
  });

  it("does nothing outside a field", () => {
    const { getByRole } = setup(<Editor />);
    const editor = getByRole("button");
    expect(editor.id).toBe("");
    act(() => editor.click());
    expect(editor.textContent).toBe("");
  });
});
