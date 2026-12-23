import { Fragment, useState } from "react";
import { describe, expect, it } from "vitest";
import { setup } from "../test/render.js";
import {
  Accordion,
  Button,
  CheckboxGroup,
  Combobox,
  DialogTrigger,
  GridList,
  ListBox,
  ListBoxOption,
  Map,
  MenuTrigger,
  NavigationMenu,
  PopoverTrigger,
  RadioGroup,
  Select,
  Steps,
  Tabs,
  TagPicker,
  ToggleButtonGroup,
  TooltipTrigger,
} from "./index.js";

type Plan = "basic" | "pro";

// Checked by `pnpm typecheck`: a state setter for a union of values fits every selection root.
export function TypedRoots() {
  const [plan, setPlan] = useState<Plan>("basic");
  const [optional, setOptional] = useState<Plan | "">("");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [text, setText] = useState("");
  return (
    <>
      <Select value={plan} onChange={setPlan} />
      <Select<Plan> defaultValue="basic" onChange={setPlan} />
      <Select as="div" className="wide" value={plan} onChange={setPlan} />
      <Select value={text} onChange={setText} />
      {/* A default is only a starting point, so it does not narrow what onChange receives. */}
      <Select defaultValue="basic" onChange={(value) => setText(value)} />
      <ListBox defaultValue="basic" onChange={(value) => setText(value)} />
      <Tabs value={plan} onChange={setPlan} />
      <Steps value={plan} onChange={setPlan} />
      <RadioGroup value={plan} onChange={setPlan} />
      <ListBox value={plan} onChange={setPlan} />
      <ListBox type="multiple" value={plans} onChange={setPlans} />
      <GridList value={plan} onChange={setPlan} />
      <GridList type="multiple" value={plans} onChange={setPlans} />
      <CheckboxGroup value={plans} onChange={setPlans} />
      <TagPicker value={plans} onChange={setPlans}>
        {({ remove, value }) => (
          <button onClick={() => value[0] && remove(value[0])}>Remove</button>
        )}
      </TagPicker>
      {/* These can become empty, so their value includes "". */}
      <Accordion value={optional} onChange={setOptional} />
      <Accordion type="multiple" value={plans} onChange={setPlans} />
      <ToggleButtonGroup value={optional} onChange={setOptional} />
      <ToggleButtonGroup type="multiple" value={plans} onChange={setPlans} />
      <Combobox value={optional} onChange={setOptional} />
      <NavigationMenu value={optional} onChange={setOptional} />
      <Map value={optional} onChange={setOptional} />
      {/* @ts-expect-error a value outside the union */}
      <Select<Plan> value="other" />
      {/* @ts-expect-error DOM props are only accepted together with as */}
      <Select value={plan} className="wide" />
      {/* @ts-expect-error a collapsible accordion can report "" */}
      <Accordion value={plan} onChange={setPlan} />
    </>
  );
}

// Checked by `pnpm typecheck`: a button part takes the props of the element named by `as`.
export function TypedTriggers() {
  return (
    <>
      <PopoverTrigger as={Button} pending onClick={(event) => event.currentTarget.form} />
      <MenuTrigger as="a" href="/plans" />
      <TooltipTrigger as={Fragment} aria-label="Plans">
        <button>i</button>
      </TooltipTrigger>
      {/* @ts-expect-error Button takes a boolean */}
      <DialogTrigger as={Button} pending="yes" />
      {/* @ts-expect-error a plain button has no pending state */}
      <DialogTrigger pending />
      {/* @ts-expect-error a prop Button does not have */}
      <DialogTrigger as={Button} loading />
    </>
  );
}

describe("typed selection values", () => {
  it("passes the chosen value to a union's setter", async () => {
    function Example() {
      const [plan, setPlan] = useState<Plan>("basic");
      return (
        <ListBox aria-label={`Plan: ${plan}`} value={plan} onChange={setPlan}>
          <ListBoxOption value="basic">Basic</ListBoxOption>
          <ListBoxOption value="pro">Pro</ListBoxOption>
        </ListBox>
      );
    }
    const { user, getByRole } = setup(<Example />);
    await user.click(getByRole("option", { name: "Pro" }));
    expect(getByRole("listbox", { name: "Plan: pro" })).toBeTruthy();
  });
});
