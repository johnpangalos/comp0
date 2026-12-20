import { memo, type ReactNode } from "react";
import { type CatalogEntry } from "../catalog/types.js";
import { Binding, Computed, ValidNode } from "../validate/values.js";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) return false;
  const prototype = Object.getPrototypeOf(value) as unknown;
  return prototype === Object.prototype || prototype === null;
}

/**
 * Turns validated props into the props a facade renders: nested components become keyed React
 * elements, and bindings and computed values stay for the facade's hooks to read.
 */
function resolveValue(value: unknown): unknown {
  if (value instanceof ValidNode) return <NodeView key={value.key} node={value} />;
  if (value instanceof Binding || value instanceof Computed) return value;
  if (Array.isArray(value)) return value.map(resolveValue);
  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, resolveValue(item)]),
    );
  }
  return value;
}

/** The props a facade renders for validated props. */
export function resolveProps(props: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(props).map(([key, value]) => [key, resolveValue(value)]),
  );
}

// Finished responses can recreate every validated leaf for a one-line edit.
// Compare plain data within a leaf only. Nested nodes, bindings and expressions
// have their own identity and must reach their normal render paths.
function sameData(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left)) {
    if (!Array.isArray(right) || left.length !== right.length) return false;
    for (let i = 0; i < left.length; i++) {
      if (!sameData(left[i], right[i])) return false;
    }
    return true;
  }
  if (!isPlainObject(left) || !isPlainObject(right)) return false;
  const keys = Object.keys(left);
  const next = Object.keys(right);
  return (
    keys.length === next.length &&
    keys.every((key, i) => key === next[i] && sameData(left[key], right[key]))
  );
}

type NodeViewProps = { node: ValidNode };

/** Renders one validated component with its catalog entry's facade. */
export const NodeView = memo(
  function RenderNode({ node }: NodeViewProps): ReactNode {
    // A node validated against specs alone has nothing to render with.
    if (!("component" in node.entry)) return null;
    const Facade = (node.entry as CatalogEntry).component;
    return <Facade {...resolveProps(node.props)} />;
  },
  ({ node: a }, { node: b }) =>
    a === b || (a.key === b.key && a.entry === b.entry && sameData(a.props, b.props)),
);
