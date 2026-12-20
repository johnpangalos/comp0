import {
  type GridListGroupDropTarget,
  type GridListGroupSource,
  type GridListMove,
  type GridListOrder,
} from "./grid-list-shared.js";

/** Pure order arithmetic for moving rows between the named lists of a GridListReorderGroup. */

export type MoveProposal = {
  next: Record<string, string[]>;
  move: GridListMove;
};

export type ListPosition = { list: string; position: number };

export function cloneOrder(order: GridListOrder): Record<string, string[]> {
  return Object.fromEntries(Object.entries(order).map(([name, values]) => [name, [...values]]));
}

export function ordersMatch(left: GridListOrder, right: GridListOrder) {
  const names = Object.keys(left);
  if (names.length !== Object.keys(right).length) return false;
  return names.every((name) => {
    const leftValues = left[name];
    const rightValues = right[name];
    if (!leftValues || !rightValues || leftValues.length !== rightValues.length) return false;
    return leftValues.every((value, index) => value === rightValues[index]);
  });
}

export function labelsMatch(left: Record<string, string>, right: Record<string, string>) {
  const names = Object.keys(left);
  if (names.length !== Object.keys(right).length) return false;
  return names.every((name) => left[name] === right[name]);
}

/** Index row ownership once for all move buttons, rejecting duplicate values. */
export function assertUniqueRows(order: GridListOrder) {
  const ownerByValue = new Map<string, string>();
  for (const [name, values] of Object.entries(order)) {
    for (const rowValue of values) {
      const owner = ownerByValue.get(rowValue);
      if (owner !== undefined) {
        throw new Error(
          `GridListReorderGroup value "${rowValue}" appears in both "${owner}" and "${name}". Row values must be unique across the group.`,
        );
      }
      ownerByValue.set(rowValue, name);
    }
  }
  return ownerByValue;
}

/** The list's accessible name: aria-labelledby text, then aria-label, then its key. */
export function resolveListLabel(name: string, element: HTMLElement | undefined) {
  const labelledBy = element?.getAttribute("aria-labelledby")?.trim().split(/\s+/) ?? [];
  const referencedLabel = labelledBy
    .map((id) => element?.ownerDocument.getElementById(id)?.textContent?.trim())
    .filter(Boolean)
    .join(" ");
  if (referencedLabel) return referencedLabel;
  return element?.getAttribute("aria-label")?.trim() || name;
}

export function getMoveProposal(
  order: GridListOrder,
  source: Pick<GridListGroupSource, "list" | "value">,
  target: GridListGroupDropTarget,
): MoveProposal | null {
  const sourceValues = order[source.list];
  const targetValues = order[target.list];
  if (!sourceValues || !targetValues) return null;
  const sourceIndex = sourceValues.indexOf(source.value);
  if (sourceIndex < 0) return null;

  const same = source.list === target.list;
  let position = targetValues.length;
  if (target.value !== null) {
    if (target.value === source.value) return null;
    position = targetValues.indexOf(target.value);
    if (position < 0) return null;
    if (target.edge === "after") position++;
  }
  if (same && position > sourceIndex) position--;
  return proposalAtPosition(order, source, sourceIndex, { list: target.list, position });
}

// Keyboard candidates already identify a slot after removing the source.
// Keep a fresh snapshot for every guard, without searching for either row again.
export function proposalAtPosition(
  order: GridListOrder,
  source: Pick<GridListGroupSource, "list" | "value">,
  sourceIndex: number,
  { list, position: targetIndex }: ListPosition,
): MoveProposal | null {
  if (source.list === list && targetIndex === sourceIndex) return null;
  const next = cloneOrder(order);
  next[source.list]!.splice(sourceIndex, 1);
  const destination = next[list]!;
  const before = destination[targetIndex] ?? null;
  destination.splice(targetIndex, 0, source.value);

  return {
    next,
    move: {
      value: source.value,
      from: { list: source.list, index: sourceIndex },
      to: { list, index: targetIndex },
      before,
    },
  };
}

/** The rows of `list` without the moved row: the slots a drop can land between. */
export function destinationValues(order: GridListOrder, list: string, moved: string) {
  return (order[list] ?? []).filter((rowValue) => rowValue !== moved);
}

/** The drop target for inserting at `position` among the destination rows. */
export function targetAtPosition(
  order: GridListOrder,
  list: string,
  position: number,
  moved: string,
): GridListGroupDropTarget {
  const anchor = destinationValues(order, list, moved)[position];
  if (anchor === undefined) return { list, value: null, edge: "after" };
  return { list, value: anchor, edge: "before" };
}

/** The insertion slot the current target points at, or the moved row's own slot without one. */
export function currentPosition(
  order: GridListOrder,
  source: GridListGroupSource,
  target: GridListGroupDropTarget | null,
): ListPosition {
  if (!target) {
    return { list: source.list, position: (order[source.list] ?? []).indexOf(source.value) };
  }
  const destination = destinationValues(order, target.list, source.value);
  if (target.value === null) return { list: target.list, position: destination.length };
  const anchorIndex = destination.indexOf(target.value);
  return {
    list: target.list,
    position: target.edge === "before" ? anchorIndex : anchorIndex + 1,
  };
}

/**
 * The slots an arrow key tries, nearest first. Up and Down walk the current
 * list; Left and Right visit the neighboring list, starting at the same
 * position and fanning outward.
 */
export function* keyboardCandidates(
  order: GridListOrder,
  source: GridListGroupSource,
  current: ListPosition,
  direction: "up" | "down" | "left" | "right",
) {
  if (direction === "up" || direction === "down") {
    const last = destinationValues(order, current.list, source.value).length;
    const step = direction === "up" ? -1 : 1;
    for (let next = current.position + step; next >= 0 && next <= last; next += step) {
      yield { list: current.list, position: next };
    }
    return;
  }
  const listNames = Object.keys(order);
  const nextList = listNames[listNames.indexOf(current.list) + (direction === "left" ? -1 : 1)];
  if (nextList === undefined) return;
  const last = destinationValues(order, nextList, source.value).length;
  const preferred = Math.min(current.position, last);
  yield { list: nextList, position: preferred };
  for (let offset = 1; offset <= last; offset += 1) {
    const above = preferred - offset;
    const below = preferred + offset;
    if (above >= 0) yield { list: nextList, position: above };
    if (below <= last) yield { list: nextList, position: below };
  }
}
