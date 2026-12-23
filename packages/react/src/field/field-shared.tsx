import { type ControllableStateControls } from "@comp0/core";
import {
  Children,
  isValidElement,
  useId,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createRequiredContext } from "../internal/context.js";

type FeedbackPart = "description" | "error" | "character-count";
/** Called by a mounted feedback part; returns its cleanup. */
type RegisterFeedback = (part: FeedbackPart) => () => void;

export type FieldContextValue = {
  controlId: string;
  labelId: string;
  descriptionId: string;
  errorId: string;
  characterCountId?: string | undefined;
  textControl?: true | undefined;
  disabled?: boolean | undefined;
  invalid?: boolean | undefined;
  required?: boolean | undefined;
  value?: string | undefined;
  setValue?: ((value: string) => void) | undefined;
  valueState?: ControllableStateControls<string> | undefined;
  descriptionMounted?: boolean | undefined;
  errorMounted?: boolean | undefined;
  characterCountMounted?: boolean | undefined;
  /** The browser's message for the control, in a field with `validate="native"`. */
  validationMessage?: string | undefined;
  /** Present only in a field with `validate="native"`; "" clears the error. */
  setValidationMessage?: ((message: string) => void) | undefined;
  registerFeedback?: RegisterFeedback | undefined;
};

// Controls work with or without a surrounding field, so parts read the optional context.
export const [FieldContext, , useFieldContext] = createRequiredContext<FieldContextValue>("Field");

export function useFieldIds(id: string | undefined) {
  const reactId = useId();
  const controlId = id ?? `comp0-${reactId}`;

  return {
    controlId,
    labelId: `${controlId}-label`,
    descriptionId: `${controlId}-description`,
    errorId: `${controlId}-error`,
    characterCountId: `${controlId}-character-count`,
  };
}

export const fieldFeedbackPart = Symbol("comp0.field-feedback-part");
type FieldFeedbackComponent = {
  [fieldFeedbackPart]?: FeedbackPart;
};

/** Reads declaratively rendered feedback so ARIA relationships exist in server markup. */
export function fieldFeedback(children: ReactNode, invalid = false) {
  let descriptionMounted = false;
  let errorMounted = false;
  let characterCountMounted = false;

  const visit = (nodes: ReactNode) => {
    if (nodes === null || nodes === undefined || typeof nodes === "boolean") return;
    if (typeof nodes === "string" || typeof nodes === "number") return;
    if (Array.isArray(nodes)) {
      for (let i = 0; i < nodes.length; i += 1) {
        visit(nodes[i]);
        if (descriptionMounted && errorMounted && characterCountMounted) return;
      }
      return;
    }
    if (isValidElement<{ children?: ReactNode; forceMount?: boolean }>(nodes)) {
      const type = nodes.type as FieldFeedbackComponent;
      const part = type[fieldFeedbackPart];
      if (part === "description") descriptionMounted = true;
      if (part === "error" && (invalid || Boolean(nodes.props.forceMount))) {
        errorMounted = true;
      }
      if (part === "character-count") characterCountMounted = true;
      if (!descriptionMounted || !errorMounted || !characterCountMounted) {
        visit(nodes.props.children);
      }
      return;
    }
    // Delegate iterables, lazy children and promises to React.
    Children.forEach(nodes, (child) => {
      if (isValidElement(child)) visit(child);
    });
  };
  visit(children);
  return { characterCountMounted, descriptionMounted, errorMounted };
}

const feedbackBits: Record<FeedbackPart, number> = {
  description: 1,
  error: 2,
  "character-count": 4,
};

/** Which feedback parts are mounted in a field, as bits so a snapshot is a primitive. */
function createFeedbackStore() {
  const counts: Record<FeedbackPart, number> = { description: 0, error: 0, "character-count": 0 };
  const listeners = new Set<() => void>();
  let mounted = 0;
  const update = (part: FeedbackPart, change: number) => {
    counts[part] += change;
    const bit = feedbackBits[part];
    const next = counts[part] > 0 ? mounted | bit : mounted & ~bit;
    if (next === mounted) return;
    mounted = next;
    for (const listener of listeners) listener();
  };
  return {
    get: () => mounted,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    register(part: FeedbackPart) {
      update(part, 1);
      return () => update(part, -1);
    },
  };
}

/**
 * The feedback parts a field root holds, to spread into its context. Parts written in the
 * root's JSX are read from `children`, so server HTML has the ARIA relationships. Parts inside
 * a consumer's own component are invisible there and register once they mount. The snapshot
 * leaves out what the walk already found, so only the second kind costs the root a render.
 */
export function useFieldFeedback(children: ReactNode, invalid = false) {
  const [store] = useState(createFeedbackStore);
  const feedback = fieldFeedback(children, invalid);
  let found = 0;
  if (feedback.descriptionMounted) found |= feedbackBits.description;
  if (feedback.errorMounted) found |= feedbackBits.error;
  if (feedback.characterCountMounted) found |= feedbackBits["character-count"];
  const registered = useSyncExternalStore(
    store.subscribe,
    () => store.get() & ~found,
    () => 0,
  );
  const mounted = found | registered;
  return {
    descriptionMounted: (mounted & feedbackBits.description) !== 0,
    errorMounted: (mounted & feedbackBits.error) !== 0,
    characterCountMounted: (mounted & feedbackBits["character-count"]) !== 0,
    registerFeedback: store.register,
  };
}

/** Tells the surrounding field that this feedback part is on the page while `mounted`. */
export function useRegisteredFeedback(
  field: FieldContextValue | null,
  part: FeedbackPart,
  mounted = true,
) {
  const register = field?.registerFeedback;
  useLayoutEffect(() => {
    if (mounted) return register?.(part);
  }, [mounted, part, register]);
}

export function describedBy(
  context: FieldContextValue | null,
  describedByProp?: string | undefined,
) {
  const hasDescription = context?.descriptionMounted ?? false;
  const hasError = context?.errorMounted ?? false;
  return [
    describedByProp,
    hasDescription ? context?.descriptionId : undefined,
    context?.invalid && hasError ? context.errorId : undefined,
    context?.characterCountMounted ? context.characterCountId : undefined,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
}
