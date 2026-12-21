import {
  maxJsxDepth,
  maxJsxLength,
  maxJsxNodes,
  parsePartialJsx,
  type JsxElement,
  type JsxNode,
} from "../jsx/parse.js";
import { maxErrors, type GenUIError } from "../validate/errors.js";
import { builtInVocabulary } from "./builtins.js";
import { type Vocabulary } from "./spec.js";
import { type StateContract } from "./state.js";
import { isComponentId, validateJsx, type ValidJsxElement, type ValidJsxNode } from "./validate.js";

type EditTarget = {
  target: string;
  expectedRevision: number;
  /** The complete target, retaining literal schema inputs and stable positional keys. */
  raw: JsxElement;
  /** The separately validated target; props hold schema outputs and exclude protocol metadata. */
  validated: ValidJsxElement;
};
export type JsxEditOperation =
  | (EditTarget & { kind: "update" })
  | (EditTarget & { kind: "append"; rawChildren: JsxNode[]; children: ValidJsxNode[] });

export type ValidateEditsOptions = {
  history: readonly string[];
  vocabulary: Vocabulary;
  state?: StateContract | undefined;
  /** Selects the children of one named hole envelope in each response. */
  scope?: string | undefined;
  /** Maximum accumulated direct roots in this view or hole. */
  max?: number | undefined;
};
export type ValidatedEdits = {
  operations: JsxEditOperation[];
  errors: GenUIError[];
  rawNodes: JsxNode[];
  nodes: ValidJsxNode[];
};

function copy(node: JsxNode, prefix = ""): JsxNode {
  const key = prefix + node.key;
  if (node.kind !== "element") return { ...node, key };
  return {
    ...node,
    key,
    props: { ...node.props },
    children: node.children.map((child) => copy(child, prefix)),
  };
}

function named(nodes: readonly ValidJsxNode[]): Map<string, ValidJsxElement>;
function named(nodes: readonly JsxNode[]): Map<string, JsxElement>;
function named(
  nodes: readonly (JsxNode | ValidJsxNode)[],
): Map<string, JsxElement | ValidJsxElement> {
  const result = new Map<string, JsxElement | ValidJsxElement>();
  function visit(node: JsxNode | ValidJsxNode) {
    if (node.kind !== "element") return;
    if (isComponentId(node.props.id)) result.set(node.props.id, node);
    // Validated nodes carry their ID outside props.
    if ("id" in node && isComponentId(node.id)) result.set(node.id, node);
    for (const child of node.children) visit(child);
  }
  for (const node of nodes) visit(node);
  return result;
}

/** Replays raw accepted responses, then validates one complete edit turn atomically. */
export function validateEdits(source: string, options: ValidateEditsOptions): ValidatedEdits {
  const max = options.max ?? maxJsxNodes;
  if (!Number.isInteger(max) || max < 1 || max > maxJsxNodes) {
    throw new Error(`An edit scope's max must be between 1 and ${maxJsxNodes}.`);
  }
  const errors: GenUIError[] = [];
  let document: JsxNode[] = [];
  let validatedDocument: ValidJsxNode[] = [];
  function result(operations: JsxEditOperation[] = []): ValidatedEdits {
    return { operations, errors, rawNodes: document, nodes: validatedDocument };
  }
  function report(path: string, code: GenUIError["code"], message: string) {
    if (errors.length < maxErrors) errors.push({ path, code, message });
  }
  if (options.history.length >= 1000)
    report("", "limit", "A conversation accepts at most 1000 turns.");
  let length = source.length;
  for (const turn of options.history) length += turn.length;
  if (length > maxJsxLength)
    report("", "limit", `Conversation JSX exceeds ${maxJsxLength} characters.`);
  if (errors.length) return result();

  let revisions = new Map<string, number>();
  function validate(nodes: JsxNode[]) {
    if (nodes.length > max) {
      report("", "limit", `This scope accepts at most ${max} direct children.`);
      return;
    }
    let count = 0;
    const pending = nodes.map((node) => ({ node, depth: 0 }));
    while (pending.length) {
      const { node, depth } = pending.pop()!;
      count += 1;
      if (count > maxJsxNodes || (node.kind === "element" && depth >= maxJsxDepth)) {
        report(
          node.key,
          "limit",
          `Conversation trees accept at most ${maxJsxNodes} nodes and ${maxJsxDepth} element levels.`,
        );
        return;
      }
      if (node.kind === "element") {
        for (const child of node.children) pending.push({ node: child, depth: depth + 1 });
      }
    }
    const result = validateJsx({ nodes, errors: [], complete: true }, options);
    for (const error of result.errors) report(error.path, error.code, error.message);
    if (!errors.length) return result.nodes;
    return undefined;
  }
  // Only built-in leaves without state, bindings or collection constraints
  // can be validated outside their parent after a props-only change.
  const builtInsOnly =
    !options.state &&
    options.vocabulary.specs.every((entry) => builtInVocabulary.get(entry.name) === entry);
  function independentLeaf(target: JsxElement) {
    if (!builtInsOnly) return false;
    const entry = options.vocabulary.get(target.name);
    if (!entry || entry.identity || entry.parents || entry.binding) return false;
    if (!entry.children) return target.children.length === 0;
    if (entry.children !== "text" && entry.children !== "label") return false;
    return target.children.every((child) => child.kind === "text");
  }
  function updatedProps(operation: JsxElement, target: JsxElement) {
    if (operation.children.length) {
      report(
        operation.key,
        "invalid-prop",
        "Update changes props only; it cannot contain children.",
      );
      return;
    }
    const changed = Object.keys(operation.props).filter((key) => key !== "id");
    if (!changed.length) {
      report(operation.key, "missing-prop", "Update must supply at least one prop.");
      return;
    }
    if (changed.includes("name") || changed.includes("bind")) {
      report(operation.key, "invalid-prop", "Update cannot change a component's name or binding.");
      return;
    }
    const identity = options.vocabulary.get(target.name)?.identity;
    if (
      identity &&
      changed.includes(identity.prop) &&
      operation.props[identity.prop] !== target.props[identity.prop]
    ) {
      report(
        operation.key,
        "invalid-prop",
        "Update cannot change a collection item's value identity.",
      );
      return;
    }
    const props = { ...operation.props };
    delete props.id;
    return { ...target.props, ...props };
  }

  let historyTargets = new Map<string, JsxElement>();
  let validatedTargets: Map<string, ValidJsxElement> | undefined;
  let historyMeta: { count: number; depths: Map<string, number> } | undefined;

  function computeHistoryMeta() {
    let count = 0;
    const depths = new Map<string, number>();
    const stack = document.map((node) => ({ node, depth: 0 }));
    while (stack.length) {
      const { node, depth } = stack.pop()!;
      count += 1;
      if (node.kind === "element") {
        if (isComponentId(node.props.id)) depths.set(node.props.id, depth);
        for (const child of node.children) stack.push({ node: child, depth: depth + 1 });
      }
    }
    return { count, depths };
  }

  // History needs only the final version of each leaf. Validate each change
  // against the previous one, but publish nothing until the whole turn passes.
  // A rejected update has already reported its error. Only return false if
  // the turn needs the full document and its constraints.
  function replayUpdates(operations: JsxElement[]) {
    if (!operations.every((operation) => operation.name === "Update")) return false;
    const pending = new Map<
      string,
      { raw: JsxElement; validated: ValidJsxElement; revision: number }
    >();
    for (const operation of operations) {
      const id = operation.props.id;
      if (!isComponentId(id)) return false;
      const previous = pending.get(id);
      const target = previous?.raw ?? historyTargets.get(id);
      if (!target || !independentLeaf(target)) return false;
      const props = updatedProps(operation, target);
      if (!props) return true;
      const raw = { ...target, props };
      const valid = validate([raw]);
      if (!valid) return true;
      const validated = valid[0];
      validatedTargets ??= named(validatedDocument);
      if (validated?.kind !== "element" || validated.id !== id || !validatedTargets.has(id))
        return false;
      const revision = (previous?.revision ?? revisions.get(id) ?? 0) + 1;
      pending.set(id, { raw, validated, revision });
    }
    for (const [id, change] of pending) {
      historyTargets.get(id)!.props = change.raw.props;
      validatedTargets!.get(id)!.props = change.validated.props;
      revisions.set(id, change.revision);
    }
    return true;
  }

  // Replay historical Append turns targeting generic "nodes" containers without
  // deep-copying or re-validating the entire prior document when every appended
  // child is an independent built-in subtree within the global node and depth caps.
  function replayAppends(operations: JsxElement[], turnIndex: number) {
    if (!operations.every((operation) => operation.name === "Append")) return false;
    historyMeta ??= computeHistoryMeta();
    validatedTargets ??= named(validatedDocument);
    let projectedCount = historyMeta.count;
    const addedIds = new Set<string>();
    const staged: {
      targetId: string;
      rawChildren: JsxNode[];
      validatedChildren: ValidJsxNode[];
      newTargets: { id: string; raw: JsxElement; validated: ValidJsxElement; depth: number }[];
    }[] = [];
    for (let opIndex = 0; opIndex < operations.length; opIndex += 1) {
      const operation = operations[opIndex]!;
      const targetId = operation.props.to;
      if (!isComponentId(targetId)) return false;
      if (Object.keys(operation.props).some((key) => key !== "to")) return false;
      if (!operation.children.length) return false;
      const target = historyTargets.get(targetId);
      const validatedTarget = validatedTargets.get(targetId);
      const targetDepth = historyMeta.depths.get(targetId);
      if (!target || !validatedTarget || targetDepth === undefined) return false;
      const targetEntry = options.vocabulary.get(target.name);
      if (
        !targetEntry ||
        targetEntry.children !== "nodes" ||
        targetEntry.identity ||
        targetEntry.parents
      ) {
        return false;
      }
      // Verify every top-level child can be validated standalone (no outer parent/identity scope)
      // and check node count, depth, and duplicate IDs before committing anything.
      let addedNodes = 0;
      const newIdsInOp: { id: string; depth: number }[] = [];
      const stack = operation.children.map((child) => ({
        node: child,
        depth: targetDepth + 1,
        top: true,
      }));
      while (stack.length) {
        const { node, depth, top } = stack.pop()!;
        addedNodes += 1;
        if (
          projectedCount + addedNodes > maxJsxNodes ||
          (node.kind === "element" && depth >= maxJsxDepth)
        ) {
          return false;
        }
        if (node.kind === "element") {
          const entry = options.vocabulary.get(node.name);
          if (!entry) return false;
          if (top && (entry.parents || entry.identity)) return false;
          if (isComponentId(node.props.id)) {
            if (historyTargets.has(node.props.id) || addedIds.has(node.props.id)) return false;
            addedIds.add(node.props.id);
            newIdsInOp.push({ id: node.props.id, depth });
          }
          for (const child of node.children)
            stack.push({ node: child, depth: depth + 1, top: false });
        }
      }
      const rawChildren = operation.children.map((child) =>
        copy(child, `/edit/${turnIndex}/${opIndex}`),
      );
      const validated = validateJsx({ nodes: rawChildren, errors: [], complete: true }, options);
      if (validated.errors.length) {
        for (const error of validated.errors) report(error.path, error.code, error.message);
        return true;
      }
      const rawMap = named(rawChildren);
      const validMap = named(validated.nodes);
      const newTargets: {
        id: string;
        raw: JsxElement;
        validated: ValidJsxElement;
        depth: number;
      }[] = [];
      for (const { id, depth } of newIdsInOp) {
        const raw = rawMap.get(id);
        const valid = validMap.get(id);
        if (!raw || !valid) return false;
        newTargets.push({ id, raw, validated: valid, depth });
      }
      projectedCount += addedNodes;
      staged.push({ targetId, rawChildren, validatedChildren: validated.nodes, newTargets });
    }
    for (const item of staged) {
      historyTargets.get(item.targetId)!.children.push(...item.rawChildren);
      validatedTargets.get(item.targetId)!.children.push(...item.validatedChildren);
      revisions.set(item.targetId, (revisions.get(item.targetId) ?? 0) + 1);
      for (const added of item.newTargets) {
        historyTargets.set(added.id, added.raw);
        validatedTargets.set(added.id, added.validated);
        historyMeta.depths.set(added.id, added.depth);
        revisions.set(added.id, 0);
      }
    }
    historyMeta.count = projectedCount;
    return true;
  }

  function turn(text: string, index: number, current: boolean): JsxEditOperation[] {
    const parsed = parsePartialJsx(text, { final: true });
    for (const error of parsed.errors) report(error.path, error.code, error.message);
    if (!parsed.complete && !errors.length)
      report("", "truncated", "An edit or history turn must be complete and nonempty.");
    if (errors.length) return [];
    let nodes = parsed.nodes;
    if (options.scope !== undefined) {
      const envelopes = nodes.filter(
        (node) => node.kind === "element" && node.name === options.scope,
      );
      if (envelopes.length === 0) return [];
      if (envelopes.length !== 1) {
        report(
          "",
          "invalid-prop",
          `The response must fill the ${options.scope} hole exactly once.`,
        );
        return [];
      }
      nodes = (envelopes[0] as JsxElement).children;
    }
    if (!nodes.length) {
      report("", "missing-prop", "A turn must contain components or edit operations.");
      return [];
    }
    const isEdit = (node: JsxNode): node is JsxElement =>
      node.kind === "element" && (node.name === "Update" || node.name === "Append");
    const edit = nodes.some(isEdit);
    if (!edit) {
      if (current) {
        report("", "invalid-prop", "An edit turn contains only Update and Append operations.");
        return [];
      }
      let prefix = "";
      if (index > 0) prefix = `/turn/${index}`;
      const next = [...document, ...nodes.map((node) => copy(node, prefix))];
      const valid = validate(next);
      if (!valid) return [];
      document = next;
      validatedDocument = valid;
      historyTargets = named(document);
      validatedTargets = undefined;
      historyMeta = undefined;
      for (const id of historyTargets.keys()) if (!revisions.has(id)) revisions.set(id, 0);
      return [];
    }
    if (!nodes.every(isEdit)) {
      report(
        "",
        "invalid-prop",
        "Do not mix Update or Append operations with a new component tree.",
      );
      return [];
    }
    if (!current && builtInsOnly && (replayUpdates(nodes) || replayAppends(nodes, index)))
      return [];
    const next = document.map((node) => copy(node));
    const nextRevisions = new Map(revisions);
    const targets = named(next);
    const operations: JsxEditOperation[] = [];
    let nextValidated: ValidJsxNode[] = [];
    for (const [operationIndex, operation] of nodes.entries()) {
      let targetId = operation.props.id;
      if (operation.name === "Append") targetId = operation.props.to;
      if (!isComponentId(targetId)) {
        report(operation.key, "invalid-prop", `${operation.name} requires a simple target ID.`);
        return [];
      }
      const target = targets.get(targetId);
      if (!target) {
        report(
          operation.key,
          "invalid-prop",
          `No mounted component has id ${JSON.stringify(targetId)}.`,
        );
        return [];
      }
      const expectedRevision = nextRevisions.get(targetId) ?? 0;
      let rawChildren: JsxNode[] = [];
      let independent = false;
      if (operation.name === "Update") {
        const props = updatedProps(operation, target);
        if (!props) return [];
        target.props = props;
        independent = operationIndex < nodes.length - 1 && independentLeaf(target);
      } else {
        if (Object.keys(operation.props).some((key) => key !== "to")) {
          report(operation.key, "unknown-prop", "Append accepts only its to attribute.");
          return [];
        }
        if (!operation.children.length) {
          report(operation.key, "missing-prop", "Append must supply at least one child.");
          return [];
        }
        rawChildren = operation.children.map((child) =>
          copy(child, `/edit/${index}/${operationIndex}`),
        );
        target.children.push(...rawChildren);
      }
      // Validate every intermediate value and its revision. Validate the
      // complete candidate tree before any part of the batch is committed.
      const valid = validate(independent ? [target] : next);
      if (!valid) return [];
      nextValidated = valid;
      const validated = named(valid).get(targetId) as ValidJsxElement | undefined;
      if (!validated) {
        report(operation.key, "invalid-prop", "The updated target must remain a valid component.");
        return [];
      }
      nextRevisions.set(targetId, expectedRevision + 1);
      if (rawChildren.length) {
        for (const [id, child] of named(rawChildren)) {
          targets.set(id, child);
          nextRevisions.set(id, 0);
        }
      }
      const raw = copy(target) as JsxElement;
      if (operation.name === "Update")
        operations.push({ kind: "update", target: targetId, expectedRevision, raw, validated });
      else {
        const keys = new Set(rawChildren.map((child) => child.key));
        operations.push({
          kind: "append",
          target: targetId,
          expectedRevision,
          raw,
          validated,
          rawChildren: rawChildren.map((child) => copy(child)),
          children: validated.children.filter((child) => keys.has(child.key)),
        });
      }
    }
    document = next;
    validatedDocument = nextValidated;
    historyTargets = targets;
    validatedTargets = undefined;
    historyMeta = undefined;
    revisions = nextRevisions;
    return operations;
  }
  for (const [index, text] of options.history.entries()) {
    turn(text, index, false);
    if (errors.length) return result();
  }
  const operations = turn(source, options.history.length, true);
  if (errors.length) return result();
  return result(operations);
}
