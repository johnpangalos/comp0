import { useSelectionState } from "../internal/selection.js";
import {
  Children,
  useRef,
  isValidElement,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { dataAttr, useCollection } from "@comp0/core";
import { useFieldFeedback, useFieldIds } from "../field/field-shared.js";
import { FieldProvider } from "../field/FieldProvider.js";
import { type RootProps, rootElement } from "../internal/polymorphic.js";
import { resolveAutocompleteItemText } from "../autocomplete/autocomplete-shared.js";
import { PopoverContext, usePopoverState } from "../internal/overlay/index.js";
import { useLabelPass, useLabelSeed } from "../internal/collection-pass.js";
import { useFormReset } from "../internal/form-control-state.js";
import { SelectContext, SelectOptionsContext } from "./select-shared.js";
import { SelectOption } from "./SelectOption.js";
import { SelectPopover } from "./SelectPopover.js";

const nativeSelectStyle: CSSProperties = {
  border: 0,
  clipPath: "inset(50%)",
  height: 1,
  margin: -1,
  overflow: "hidden",
  padding: 0,
  position: "absolute",
  whiteSpace: "nowrap",
  width: 1,
};

type DeclarativeSelectOptionProps = {
  "aria-label"?: string | undefined;
  children?: ReactNode;
  textValue?: string | undefined;
  value?: string | undefined;
};

export type SelectProps<T extends string = string> = RootProps<{
  /** Base for the generated trigger, listbox and field ids; also the wrapper id when `as` is set. */
  id?: string | undefined;
  value?: T | undefined;
  defaultValue?: NoInfer<T> | undefined;
  /** Receives the selected option value; native input change events stay on leaf controls. */
  onChange?: ((value: T) => void) | undefined;
  /** Controlled or initial open state of the listbox; Select owns its own popover. */
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  /** Receives the next open state. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  disabled?: boolean | undefined;
  invalid?: boolean | undefined;
  required?: boolean | undefined;
  name?: string | undefined;
  form?: string | undefined;
  children?: ReactNode | undefined;
}>;

export function Select<T extends string = string>({
  id,
  value,
  defaultValue,
  onChange,
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  invalid,
  required,
  name,
  form,
  as,
  children,
  ...props
}: SelectProps<T>) {
  const ids = useFieldIds(id);
  const popover = usePopoverState({
    open,
    defaultOpen,
    onOpenChange,
    triggerId: ids.controlId,
    contentId: `${ids.controlId}-listbox`,
  });
  const collection = useCollection();
  const selectRef = useRef<HTMLSelectElement | null>(null);
  const resolvedDisabled = Boolean(disabled);
  const resolvedRequired = Boolean(required);
  const resolvedInvalid =
    props["aria-invalid"] === true || props["aria-invalid"] === "true" || Boolean(invalid);
  const feedback = useFieldFeedback(children, resolvedInvalid);
  const {
    value: selected,
    selection,
    change: setSelected,
    state: selectedState,
  } = useSelectionState<string>({
    value,
    defaultValue: defaultValue ?? "",
    onChange: onChange as ((value: string) => void) | undefined,
  });
  // The registered label is authoritative once options mount. The children
  // walk below only covers the render before that: server output and the
  // first client paint, where options have not registered yet, so the trigger
  // would otherwise render the placeholder for a selected value.
  const registeredText = useSyncExternalStore(
    collection.subscribe,
    () => collection.get(selected)?.textValue,
    () => undefined,
  );
  let declarativeSelectedText: string | undefined;
  const visitSelectOptions = (nodes: ReactNode) => {
    Children.forEach(nodes, (child) => {
      if (declarativeSelectedText !== undefined) return;
      if (!isValidElement<DeclarativeSelectOptionProps>(child)) return;
      if (child.type === SelectOption && child.props.value === selected) {
        declarativeSelectedText =
          child.props.textValue ??
          resolveAutocompleteItemText(child.props.children).text ??
          child.props["aria-label"];
        return;
      }
      visitSelectOptions(child.props.children);
    });
  };
  const unlabelled = Boolean(selected) && registeredText === undefined;
  if (unlabelled) visitSelectOptions(children);
  // An option inside a consumer's component is out of the walk's sight, so server HTML renders
  // the options once ahead of the trigger to learn its label.
  const seed = useLabelSeed();
  const pass = useLabelPass(
    seed,
    children,
    SelectPopover,
    unlabelled && declarativeSelectedText === undefined,
  );
  useFormReset({
    controlRef: selectRef,
    form,
    state: selectedState,
    readValue: (element) => element.value,
  });
  const { controlId, descriptionId, errorId, labelId } = ids;
  const fieldContext = {
    controlId,
    descriptionId,
    errorId,
    labelId,
    disabled: resolvedDisabled,
    invalid: resolvedInvalid,
    required: resolvedRequired,
    ...feedback,
  };
  const options = {
    disabled: resolvedDisabled,
    selection,
    collection,
    popover,
    listBoxId: controlId + "-listbox",
    setSelectedKey: setSelected,
    seed,
  };
  const context = {
    ...options,
    selectedKey: selected,
    triggerId: controlId,
    labelId,
    descriptionId,
    selectedText: registeredText ?? declarativeSelectedText,
  };

  const Root = rootElement(as);
  return (
    <FieldProvider value={fieldContext}>
      <PopoverContext value={popover}>
        <SelectContext value={context}>
          <Root
            data-comp0="select"
            {...props}
            id={id}
            aria-invalid={props["aria-invalid"] ?? (resolvedInvalid || undefined)}
            data-disabled={dataAttr(resolvedDisabled)}
            data-invalid={dataAttr(resolvedInvalid)}
            data-placeholder={dataAttr(selected === "")}
            data-required={dataAttr(resolvedRequired)}
            data-value={selected || undefined}
          >
            <>
              <select
                ref={selectRef}
                aria-hidden="true"
                aria-labelledby={labelId}
                disabled={resolvedDisabled}
                form={form}
                name={name}
                onChange={() => undefined}
                onInvalid={(event) => {
                  event.preventDefault();
                  event.currentTarget.ownerDocument.getElementById(controlId)?.focus();
                }}
                required={resolvedRequired}
                style={nativeSelectStyle}
                tabIndex={-1}
                value={selected}
              >
                <option aria-label="No selection" value="" />
                {selected && <option value={selected}>{selected}</option>}
              </select>
              <SelectOptionsContext value={options}>
                {pass}
                {children}
              </SelectOptionsContext>
            </>
          </Root>
        </SelectContext>
      </PopoverContext>
    </FieldProvider>
  );
}
