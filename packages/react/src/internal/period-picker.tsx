import {
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { dataAttr, useComposedRefs, useControllableState } from "@comp0/core";
import { Button } from "../button/Button.js";
import { FieldProvider } from "../field/FieldProvider.js";
import {
  describedBy,
  useFieldContext,
  useFieldFeedback,
  useFieldIds,
} from "../field/field-shared.js";
import { createRequiredContext } from "./context.js";
import { clampISODate, todayISODate } from "./date.js";
import { useWarnOnce } from "./dev.js";
import { useDisclosureTrigger } from "./disclosure-trigger.js";
import { useFormReset } from "./form-control-state.js";
import { FormValue } from "./form-value.js";
import {
  PopoverContext,
  triggerAnchorStyle,
  useOverlaySurface,
  usePopoverState,
  type PopoverContextValue,
  type PopoverPlacementProps,
} from "./overlay/index.js";
import {
  periodCellText,
  periodLabel,
  periodLimits,
  periodLocale,
  periodNavigation,
  periodOf,
  periodPage,
  validPeriod,
  type Period,
  type PeriodPage,
} from "./period.js";
import { type AsProp, type RootProps, partElement, rootElement } from "./polymorphic.js";
import { writingDirection } from "./writing-direction.js";
import { mayMoveFocus, useBusy } from "./busy.js";

export type PeriodOptions = {
  id?: string | undefined;
  children?: ReactNode;
  value?: string | undefined;
  defaultValue?: string | undefined;
  onChange?: ((value: string) => void) | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  name?: string | undefined;
  form?: string | undefined;
  disabled?: boolean | undefined;
  invalid?: boolean | undefined;
  required?: boolean | undefined;
  min?: string | undefined;
  max?: string | undefined;
  locale?: string | undefined;
};

const [PeriodContext, usePeriod] = createRequiredContext<{
  unit: Period;
  locale: string | undefined;
  disabled: boolean;
  form: string | undefined;
  value: string;
  current: string;
  page: PeriodPage;
  popover: PopoverContextValue;
  browse: (key: string) => void;
  choose: (key: string) => void;
}>("MonthPicker, WeekPicker or YearPicker");

export type PeriodRootProps = RootProps<PeriodOptions & { unit: Period }>;

export function PeriodRoot({
  unit,
  as,
  children,
  id,
  open,
  defaultOpen,
  onOpenChange,
  value,
  defaultValue,
  onChange,
  name,
  form,
  required,
  disabled = false,
  invalid = false,
  min,
  max,
  locale,
  ...props
}: PeriodRootProps) {
  const ids = useFieldIds(id);
  const warn = useWarnOnce();
  const popover = usePopoverState({
    open,
    defaultOpen,
    onOpenChange,
    triggerId: ids.controlId,
    contentId: ids.controlId + "-popover",
  });
  const [raw, setValue, state] = useControllableState({
    value,
    defaultValue: defaultValue ?? "",
    onChange,
  });
  const inputRef = useRef<HTMLInputElement>(null);
  useFormReset({ controlRef: inputRef, form, state, readValue: (element) => element.value });
  const limits = periodLimits(warn, unit, min, max);
  const language = periodLocale(warn, locale);
  let selected = raw;
  if (raw !== "" && (!validPeriod(unit, raw) || raw < limits.min || raw > limits.max)) {
    warn(
      unit + ":value",
      "Invalid or out-of-range " + unit + " value. Showing an empty selection.",
    );
    selected = "";
  }
  const current = periodOf(unit, todayISODate());
  const [cursor, setCursor] = useState<{ key: string; selected: string }>();
  // Discard uncommitted navigation on dismissal and on external selection changes.
  if (cursor && (!popover.open || selected !== cursor.selected)) setCursor(undefined);
  const focus = clampISODate(cursor?.key ?? (selected || current), limits.min, limits.max);
  const page = periodPage(unit, focus, limits, language);
  const context = {
    unit,
    locale: language,
    disabled,
    form,
    value: selected,
    current,
    page,
    popover,
    browse(key: string) {
      setCursor({ key, selected });
    },
    choose(key: string) {
      if (disabled || key < limits.min || key > limits.max) return;
      setValue(key);
      popover.requestClose();
    },
  };
  const feedback = useFieldFeedback(children, invalid);
  const Root = rootElement(as);
  return (
    <FieldProvider value={{ ...ids, disabled, invalid, required, ...feedback }}>
      <PopoverContext value={popover}>
        <PeriodContext value={context}>
          <Root
            {...props}
            data-comp0={unit + "-picker"}
            data-value={selected || undefined}
            data-required={dataAttr(required)}
            data-disabled={dataAttr(disabled)}
            data-invalid={dataAttr(invalid)}
          >
            <>
              {children}
              <FormValue
                ref={inputRef}
                name={name}
                form={form}
                value={selected}
                disabled={disabled}
                required={required}
                onInvalid={(event) => {
                  event.preventDefault();
                  popover.focusTrigger();
                }}
              />
            </>
          </Root>
        </PeriodContext>
      </PopoverContext>
    </FieldProvider>
  );
}

export type PeriodTriggerProps = ComponentProps<"button"> & AsProp;

export function PeriodTrigger({ as, ref, style, children, ...props }: PeriodTriggerProps) {
  const { unit, popover, disabled, form, value, locale } = usePeriod("PickerTrigger");
  const field = useFieldContext();
  const composed = useComposedRefs(ref, popover.setTriggerElement);
  const trigger = useDisclosureTrigger({
    as,
    open: popover.open,
    onOpenChange: popover.setOpen,
    id: popover.triggerId,
    controls: popover.contentId,
    haspopup: "dialog",
    props: { ...props, disabled: disabled || props.disabled },
  });
  const valueId = popover.triggerId + "-value";
  let labelledBy = props["aria-labelledby"];
  if (!labelledBy && !props["aria-label"] && field) {
    const contentId = children == null ? valueId : trigger.id;
    labelledBy = field.labelId + " " + contentId;
  }
  const text = value ? periodLabel(unit, value, locale) : "Choose " + unit;
  return (
    <Button
      data-comp0={unit + "-picker-trigger"}
      form={form}
      {...props}
      as={as}
      ref={composed}
      style={triggerAnchorStyle(popover.triggerId, style)}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy(field, props["aria-describedby"]) || undefined}
      aria-invalid={props["aria-invalid"] ?? (field?.invalid || undefined)}
      {...trigger}
    >
      {children ?? <span id={valueId}>{text}</span>}
    </Button>
  );
}

export type PeriodPopoverProps = ComponentProps<"div"> & AsProp & PopoverPlacementProps;

export function PeriodPopover({
  as,
  offset,
  placement,
  ref,
  style,
  onToggle,
  onKeyDown,
  ...props
}: PeriodPopoverProps) {
  const { unit, popover } = usePeriod("PickerPopover");
  const surface = useOverlaySurface<HTMLDivElement>({
    popover: "auto",
    id: props.id,
    offset,
    placement,
    ref,
    style,
    onToggle,
    initialFocus: "[role='grid'] button[tabindex='0']",
  });
  const Part = partElement(as, "div");
  return (
    <Part
      data-comp0={unit + "-picker-popover"}
      aria-label={"Choose " + unit}
      {...props}
      {...surface.props}
      role={props.role ?? "dialog"}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.key !== "Escape") return;
        event.preventDefault();
        popover.requestClose();
      }}
    />
  );
}

export type PeriodHeaderProps = ComponentProps<"span"> & AsProp;

export function PeriodHeader({ as, children, ...props }: PeriodHeaderProps) {
  const { unit, page } = usePeriod("PickerHeader");
  const Part = partElement(as, "span");
  return (
    <Part data-comp0={unit + "-picker-header"} aria-live="polite" aria-atomic="true" {...props}>
      {children ?? page.title}
    </Part>
  );
}

const pageNames = { month: "year", week: "month", year: "12 years" };

export type PeriodStepProps = ComponentProps<"button"> &
  AsProp & { direction: "previous" | "next" };

export function PeriodStep({ direction, children, onClick, ...props }: PeriodStepProps) {
  const { unit, page, browse, disabled } = usePeriod("Picker navigation");
  const target = page[direction];
  const previous = direction === "previous";
  const label = (previous ? "Previous " : "Next ") + pageNames[unit];
  return (
    <Button
      data-comp0={unit + "-picker-" + direction}
      aria-label={label}
      {...props}
      disabled={disabled || props.disabled}
      aria-disabled={!target || undefined}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        if (!target) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
        if (!event.defaultPrevented) browse(target);
      }}
    >
      {children ?? label}
    </Button>
  );
}

export type PeriodGridProps = Omit<ComponentProps<"table">, "children"> & AsProp;

export function PeriodGrid({ as, onKeyDown, ...props }: PeriodGridProps) {
  const { unit, page, disabled, locale, browse, choose, value, current } = usePeriod("PickerGrid");
  const focusTarget = useRef<HTMLButtonElement>(null);
  const requested = useRef(false);
  const busy = useBusy();
  useLayoutEffect(() => {
    if (!requested.current) return;
    requested.current = false;
    if (mayMoveFocus(busy)) focusTarget.current?.focus();
  });
  const Part = partElement(as, "table");
  return (
    <Part
      data-comp0={unit + "-picker-grid"}
      aria-label={page.title}
      {...props}
      role="grid"
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || disabled || event.metaKey || event.altKey || event.shiftKey)
          return;
        const target = periodNavigation(
          page,
          event.key,
          event.ctrlKey,
          writingDirection(event.currentTarget),
        );
        if (!target) return;
        event.preventDefault();
        if (target === page.value) return;
        requested.current = true;
        browse(target);
      }}
    >
      <tbody>
        {page.rows.map((row) => (
          <tr key={row[0]!.key}>
            {row.map((item) => {
              const key = item.key;
              const selected = value === key;
              const focused = key === page.value;
              const inactive = disabled || item.disabled;
              return (
                <td key={key} aria-selected={selected}>
                  <button
                    type="button"
                    ref={focused ? focusTarget : undefined}
                    disabled={inactive}
                    tabIndex={focused ? 0 : -1}
                    data-disabled={dataAttr(inactive)}
                    data-value={key}
                    data-selected={dataAttr(selected)}
                    data-current={dataAttr(key === current)}
                    aria-label={unit === "month" ? periodLabel(unit, key, locale) : undefined}
                    aria-current={key === current ? "date" : undefined}
                    aria-pressed={selected || undefined}
                    onClick={() => choose(key)}
                  >
                    {periodCellText(unit, key, locale)}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </Part>
  );
}
