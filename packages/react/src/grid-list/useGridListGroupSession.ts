import { useState } from "react";
import { warnOnce } from "../internal/dev.js";
import { gridListMessages } from "./grid-list-announcements.js";
import { targetForPlace } from "./grid-list-order.js";
import {
  currentPosition,
  destinationValues,
  getMoveProposal,
  keyboardCandidates,
  proposalAtPosition,
  targetAtPosition,
  type MoveProposal,
} from "./grid-list-group-order.js";
import {
  type GridListGroupDropTarget,
  type GridListGroupSource,
  type GridListMove,
  type GridListOrder,
} from "./grid-list-shared.js";
import { type useGridListGroupRegistry } from "./useGridListGroupRegistry.js";
import { type useGridListMoveTransaction } from "./useGridListMoveTransaction.js";

/**
 * The drag and keyboard-move session of a GridListReorderGroup: the dragged
 * row (`source`), its pending drop `target`, and every operation that proposes
 * a move and hands it to the transaction.
 */
export function useGridListGroupSession(options: {
  order: GridListOrder;
  canMove: ((value: GridListOrder, move: GridListMove) => boolean) | undefined;
  registry: ReturnType<typeof useGridListGroupRegistry>;
  transaction: ReturnType<typeof useGridListMoveTransaction>;
  announce: (message: string) => void;
}) {
  const { order, canMove, registry, transaction, announce } = options;
  const [source, setSource] = useState<GridListGroupSource | null>(null);
  const [target, setTarget] = useState<GridListGroupDropTarget | null>(null);

  const clear = () => {
    setSource(null);
    setTarget(null);
  };

  const proposalFor = (moveSource: GridListGroupSource, moveTarget: GridListGroupDropTarget) => {
    if (transaction.locked()) return null;
    const proposal = getMoveProposal(order, moveSource, moveTarget);
    if (!proposal) return null;
    if (canMove && !canMove(proposal.next, proposal.move)) return null;
    return proposal;
  };

  const commit = (proposal: MoveProposal, label: string) => {
    if (transaction.locked()) return;
    transaction.commit(proposal, label);
    clear();
  };

  const sourceFor = (list: string, value: string): GridListGroupSource => ({
    list,
    value,
    label: registry.rowLabel(value),
  });

  const announcePosition = (moveSource: GridListGroupSource, list: string, position: number) => {
    const total = destinationValues(order, list, moveSource.value).length + 1;
    announce(
      gridListMessages.movingToList(
        moveSource.label,
        registry.listLabel(list),
        position + 1,
        total,
      ),
    );
  };

  /** Whether the picked-up row is still in its list and enabled. */
  const canPlace = () => {
    if (!source || !order[source.list]?.includes(source.value)) return false;
    return !registry.row(source.value)?.disabled;
  };

  return {
    source,
    canPlace,
    target,
    startDrag(list: string, rowValue: string, label: string) {
      if (transaction.locked()) return;
      if (!order[list]?.includes(rowValue)) {
        warnOnce(
          `GridList:absent-row:${list}:${rowValue}`,
          `GridList "${list}" cannot move row "${rowValue}" because it is absent from GridListReorderGroup.value. The drag was ignored.`,
        );
        return;
      }
      setSource({ list, value: rowValue, label });
      setTarget(null);
    },
    setDropTarget(nextTarget: GridListGroupDropTarget | null) {
      if (transaction.locked() || !source || !nextTarget) {
        setTarget(null);
        return;
      }
      setTarget(proposalFor(source, nextTarget) ? nextTarget : null);
    },
    commitDrop() {
      if (!transaction.locked() && source && target) {
        const proposal = proposalFor(source, target);
        if (proposal) commit(proposal, source.label);
      }
      clear();
    },
    endDrag: clear,
    beginKeyboardMove(list: string, rowValue: string) {
      if (transaction.locked()) return;
      if (!order[list]?.includes(rowValue)) return;
      const label = registry.rowLabel(rowValue);
      setSource({ list, value: rowValue, label });
      setTarget(null);
      announce(gridListMessages.started(label));
    },
    retargetKeyboardMove(direction: "up" | "down" | "left" | "right") {
      if (!source || transaction.locked()) return;
      const sourceIndex = order[source.list]?.indexOf(source.value) ?? -1;
      if (sourceIndex < 0) return;
      const candidates = keyboardCandidates(
        order,
        source,
        currentPosition(order, source, target),
        direction,
      );
      for (const candidate of candidates) {
        const { list, position } = candidate;
        if (!order[list]) continue;
        // Returning to the original slot withdraws the preview.
        if (list === source.list && position === sourceIndex) {
          setTarget(null);
        } else {
          if (canMove) {
            const proposal = proposalAtPosition(order, source, sourceIndex, candidate);
            if (!proposal || !canMove(proposal.next, proposal.move)) continue;
          }
          setTarget(targetAtPosition(order, list, position, source.value));
        }
        announcePosition(source, list, position);
        return;
      }
      announce(gridListMessages.blocked(source.label));
    },
    commitKeyboardMove() {
      if (transaction.locked()) {
        clear();
        return;
      }
      if (source && target) {
        const proposal = proposalFor(source, target);
        if (proposal) {
          commit(proposal, source.label);
          return;
        }
      }
      if (source) announce(gridListMessages.cancelled(source.label));
      clear();
    },
    startPlacing(list: string, rowValue: string) {
      if (transaction.locked()) return;
      if (!order[list]?.includes(rowValue)) return;
      const label = registry.rowLabel(rowValue);
      setSource({ list, value: rowValue, label, placing: true });
      setTarget(null);
      announce(gridListMessages.placing(label));
    },
    place(list: string, rowValue: string | null) {
      if (!source) return;
      if (rowValue === source.value || !canPlace()) {
        announce(gridListMessages.cancelled(source.label));
        clear();
        return;
      }
      // Within its list the row takes the clicked row's position; in another it goes ahead of it.
      let moveTarget: GridListGroupDropTarget = { list, value: rowValue, edge: "before" };
      if (rowValue === null) moveTarget = { list, value: null, edge: "after" };
      else if (list === source.list) {
        const dropped = targetForPlace(order[list] ?? [], source.value, rowValue);
        if (dropped) moveTarget = { list, ...dropped };
      }
      const proposal = proposalFor(source, moveTarget);
      if (!proposal) {
        announce(gridListMessages.blocked(source.label));
        return;
      }
      commit(proposal, source.label);
    },
    cancelKeyboardMove() {
      if (source) announce(gridListMessages.cancelled(source.label));
      clear();
    },
    moveWithin(list: string, rowValue: string, delta: -1 | 1) {
      if (transaction.locked()) return;
      const orderedValues = order[list];
      if (!orderedValues) return;
      const index = orderedValues.indexOf(rowValue);
      const targetIndex = index + delta;
      if (index < 0 || targetIndex < 0 || targetIndex >= orderedValues.length) return;
      const moveSource = sourceFor(list, rowValue);
      const moveTarget: GridListGroupDropTarget = {
        list,
        value: orderedValues[targetIndex]!,
        edge: delta < 0 ? "before" : "after",
      };
      const proposal = proposalFor(moveSource, moveTarget);
      if (!proposal) {
        announce(gridListMessages.blocked(moveSource.label));
        return;
      }
      commit(proposal, moveSource.label);
    },
    moveTo(list: string, rowValue: string, targetList: string) {
      if (transaction.locked()) return;
      const moveSource = sourceFor(list, rowValue);
      const proposal = proposalFor(moveSource, { list: targetList, value: null, edge: "after" });
      if (!proposal) {
        announce(gridListMessages.blockedToList(moveSource.label, registry.listLabel(targetList)));
        return;
      }
      commit(proposal, moveSource.label);
    },
  };
}
