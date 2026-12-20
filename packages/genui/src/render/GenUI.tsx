import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from "react";
import { useEventCallback } from "@comp0/core";
import { BusyRegion } from "@comp0/react";
import { catalog as defaultCatalog } from "../catalog/catalog.js";
import { type CatalogEntry } from "../catalog/types.js";
import { createGenUIStore, type GenUIState, type GenUIStore } from "../state/store.js";
import { toolCaller } from "../tools/http.js";
import { type ToolCaller } from "../tools/tools.js";
import { type GenUIError } from "../validate/errors.js";
import { createPrefixParser } from "../json/parse.js";
import { validateWith } from "../validate/core.js";
import { type ValidNode } from "../validate/values.js";
import { validateResponse, type ValidatedResponse } from "../validate/validate.js";
import { GenUIContext, type GenUIAction } from "./context.js";
import { NodeView } from "./node.js";

export type GenUIProps = {
  /**
   * The model's response: the JSON text (a stream may hand it over a prefix at a time), or an
   * already parsed object. `null`, `undefined`, and the empty string render nothing.
   */
  response: unknown;
  /** The response is still arriving. Output is `aria-busy` and actions wait until it ends. */
  streaming?: boolean | undefined;
  /** The components a response may use; defaults to the built-in `catalog`. */
  catalog?: readonly CatalogEntry[] | undefined;
  /** A button was pressed, a form submitted, or a suggestion chosen. Send `action.message`. */
  onAction?: ((action: GenUIAction) => void) | undefined;
  /** The person changed a control. Receives every stored value by state key. */
  onStateChange?: ((state: GenUIState) => void) | undefined;
  /** Values to restore, such as the state `onStateChange` last reported. Read once. */
  initialState?: Readonly<Record<string, unknown>> | undefined;
  /** The finished response had problems. Send them back to the model with `formatErrors`. */
  onError?: ((errors: GenUIError[]) => void) | undefined;
  /** A store to keep outside the component, which then ignores `initialState`. */
  store?: GenUIStore | undefined;
  /** Runs the host's tools for Query nodes and `call` action steps: a function, or a tool endpoint's URL. */
  call?: ToolCaller | string | undefined;
  /** Host views the model can place by name with `{ "type": "Slot", "name": ... }`. */
  slots?: Readonly<Record<string, ReactNode>> | undefined;
};

function createStreamValidator() {
  const parse = createPrefixParser();
  const leaves = new WeakMap<object, ValidNode>();
  return (source: string) =>
    validateWith(parse(source), { catalog: defaultCatalog, complete: false }, leaves);
}

const noSlots: Readonly<Record<string, ReactNode>> = {};

const emptyResponse: ValidatedResponse = {
  root: undefined,
  errors: [],
  complete: true,
  bindings: new Map(),
};

/**
 * Publishes a growing JSON string at most once per frame after its first chunk. Frames pause in
 * a background tab, so a hidden stream catches up when the tab is shown again.
 */
function useStreamingResponse(response: unknown, streaming: boolean) {
  const text = streaming && typeof response === "string" ? response : null;
  const [shown, setShown] = useState(text);
  const pending =
    shown !== null &&
    shown !== "" &&
    text !== null &&
    text.length > shown.length &&
    text.startsWith(shown);
  const publish = useEffectEvent(() => setShown(text));

  useEffect(() => {
    if (!pending) return;
    const frame = requestAnimationFrame(() => publish());
    return () => cancelAnimationFrame(frame);
  }, [pending, shown]);

  // A new response, a parsed object, or the end of the stream takes effect immediately.
  if (!pending && shown !== text) setShown(text);
  return pending ? shown : response;
}

/**
 * Renders a model's JSON response with comp0 components. The response may be a prefix of the
 * final document: growing prefixes render progressively, nodes keep their identity, and errors
 * are reported once `streaming` is false. Output sits in a `BusyRegion`.
 */
export function GenUI({
  response,
  streaming = false,
  catalog = defaultCatalog,
  onAction,
  onStateChange,
  initialState,
  onError,
  store: provided,
  call,
  slots = noSlots,
}: GenUIProps) {
  const [ownStore] = useState(() => createGenUIStore(initialState));
  // Semantic identity: queries rerun when the caller changes, so a URL keeps one caller.
  const caller = useMemo(() => toolCaller(call), [call]);
  const store = provided ?? ownStore;
  const shown = useStreamingResponse(response, streaming);
  const blank = shown === null || shown === undefined || shown === "";
  // Retain closed children across frames, then release the parser and its source text.
  const validatePrefix = useMemo(() => {
    if (streaming && catalog === defaultCatalog) return createStreamValidator();
    return undefined;
  }, [streaming, catalog]);
  let text: string | undefined;
  if (typeof shown === "string" && catalog === defaultCatalog && (streaming || !initialState)) {
    text = shown;
  }
  // Revalidating 500 unchanged text nodes costs ~2.6 ms per host render.
  // Cache only built-in JSON with no external validation inputs.
  const cached = useMemo(() => {
    if (!text) return emptyResponse;
    if (validatePrefix) return validatePrefix(text);
    return validateResponse(text, { catalog: defaultCatalog, complete: true });
  }, [text, validatePrefix]);
  let validated = cached;
  if (!blank && text === undefined) {
    validated = validateResponse(shown, {
      catalog,
      complete: !streaming,
      known: Object.keys(initialState ?? {}),
    });
  }

  // A new inline callback each render neither resubscribes nor reports the same problems again.
  const reportState = useEffectEvent((state: GenUIState) => onStateChange?.(state));
  const reportErrors = useEffectEvent((errors: GenUIError[]) => onError?.(errors));
  // Not an effect event: child event handlers call it. Its identity stays stable across renders.
  const sendAction = useEventCallback(onAction);

  useEffect(() => store.subscribeToEdits((state) => reportState(state)), [store]);

  const failures = validated.complete && validated.errors.length > 0 ? validated.errors : undefined;
  // The same problems are reported once, however often the response is validated again.
  const failureText = failures === undefined ? "" : JSON.stringify(failures);
  // Survives StrictMode's effect replay, so development reports the same problems once too.
  const reported = useRef("");
  useEffect(() => {
    if (failureText === "" || reported.current === failureText) return;
    reported.current = failureText;
    reportErrors(JSON.parse(failureText) as GenUIError[]);
  }, [failureText]);

  const context = {
    store,
    streaming,
    bindings: validated.bindings.size ? validated.bindings : emptyResponse.bindings,
    call: caller,
    slots,
    act: (action: GenUIAction) => {
      // Acting on a half-written interface would send a half-written request.
      if (!streaming) sendAction(action);
    },
  };
  return (
    <BusyRegion busy={streaming}>
      <GenUIContext value={context}>
        {validated.root === undefined ? null : <NodeView node={validated.root} />}
      </GenUIContext>
    </BusyRegion>
  );
}
