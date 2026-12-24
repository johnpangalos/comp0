import { useEventCallback } from "@comp0/core";
import { useState, type ReactNode } from "react";
import { type RootProps, rootElement } from "../internal/polymorphic.js";
import { VisuallyHidden } from "../visually-hidden/VisuallyHidden.js";
import { assertUniqueRows, getMoveProposal } from "./grid-list-group-order.js";
import {
  GridListMoveContext,
  GridListReorderGroupContext,
  type GridListMove,
  type GridListOrder,
  type GridListReorderGroupContextValue,
} from "./grid-list-shared.js";
import { useGridListGroupRegistry } from "./useGridListGroupRegistry.js";
import { useGridListGroupSession } from "./useGridListGroupSession.js";
import { useGridListMoveTransaction } from "./useGridListMoveTransaction.js";
import { useGridListPlacing } from "./useGridListPlacing.js";

export type { GridListMove, GridListOrder } from "./grid-list-shared.js";

export type GridListReorderGroupProps = RootProps<{
  value: GridListOrder;
  onChange: (value: Record<string, string[]>, move: GridListMove) => void;
  canMove?: ((value: GridListOrder, move: GridListMove) => boolean) | undefined;
  /** Keeps a proposed move locked while an asynchronous owner decides whether to accept it. */
  pending?: boolean | undefined;
  children?: ReactNode | undefined;
}>;

export function GridListReorderGroup({
  as,
  value,
  onChange,
  canMove,
  pending = false,
  children,
  ...props
}: GridListReorderGroupProps) {
  const owners = assertUniqueRows(value);
  const [announcement, setAnnouncement] = useState("");
  const registry = useGridListGroupRegistry(value, children);
  const transaction = useGridListMoveTransaction({
    order: value,
    pending,
    onChange,
    registry,
    announce: setAnnouncement,
  });
  const session = useGridListGroupSession({
    order: value,
    canMove,
    registry,
    transaction,
    announce: setAnnouncement,
  });
  useGridListPlacing({
    placing: Boolean(session.source?.placing),
    movable: session.canPlace,
    lists: registry.listElements,
    cancel: session.cancelKeyboardMove,
  });

  const hasList = (name: string) => Object.hasOwn(value, name);
  // A move button depends on the committed order, permissions and labels, never
  // on the pointer's position. Recheck the live transaction when it is clicked.
  const moveTo = useEventCallback(session.moveTo);
  const controls = {
    hasList,
    moveTo,
    movePending: transaction.movePending,
    getListLabel: registry.listLabel,
    canMoveTo(list: string, row: string, to: string) {
      if (owners.get(row) !== list || !hasList(to)) return false;
      if (list === to && value[list]?.at(-1) === row) return false;
      if (!canMove) return true;
      const proposal = getMoveProposal(
        value,
        { list, value: row },
        { list: to, value: null, edge: "after" },
      );
      return !!proposal && canMove(proposal.next, proposal.move);
    },
  };
  const context: GridListReorderGroupContextValue = {
    source: session.source,
    target: session.target,
    focusRequest: transaction.focusRequest,
    acknowledgeFocusRequest: transaction.acknowledgeFocusRequest,
    hasList,
    registerList: registry.registerList,
    unregisterList: registry.unregisterList,
    registerRow: registry.registerRow,
    unregisterRow: registry.unregisterRow,
    startDrag: session.startDrag,
    setDropTarget: session.setDropTarget,
    commitDrop: session.commitDrop,
    endDrag: session.endDrag,
    beginKeyboardMove: session.beginKeyboardMove,
    retargetKeyboardMove: session.retargetKeyboardMove,
    commitKeyboardMove: session.commitKeyboardMove,
    cancelKeyboardMove: session.cancelKeyboardMove,
    startPlacing: session.startPlacing,
    place: session.place,
    moveWithin: session.moveWithin,
  };

  const Root = rootElement(as);
  return (
    <GridListReorderGroupContext value={context}>
      <GridListMoveContext value={controls}>
        <Root data-comp0="grid-list-reorder-group" {...props}>
          <>
            {children}
            <VisuallyHidden aria-live="polite">{announcement}</VisuallyHidden>
          </>
        </Root>
      </GridListMoveContext>
    </GridListReorderGroupContext>
  );
}
