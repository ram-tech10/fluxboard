import { useCallback, useRef, useState } from "react";
import type { Dispatch } from "react";
import type { BoardAction } from "../types/actions";
import type { BoardState } from "../types/board";

export type ColumnId = keyof BoardState["order"];

type DragState = {
  taskId: string | null;
  fromColumn: ColumnId | null;
};

export function useBoardDnD(
  dispatch: Dispatch<BoardAction>,
  getFullIndexForId: (column: ColumnId, id: string) => number
) {
  const [dragState, setDragState] = useState<DragState>({
    taskId: null,
    fromColumn: null,
  });
  const overColumnRef = useRef<ColumnId | null>(null);
  const overIndexRef = useRef<number>(0);

  const handleDragStart = useCallback(
    (taskId: string, fromColumn: ColumnId) =>
      (event: React.DragEvent<HTMLDivElement>) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", taskId);
        setDragState({ taskId, fromColumn });
      },
    []
  );

  const handleDragOver = useCallback(
    (column: ColumnId, index: number) =>
      (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        overColumnRef.current = column;
        overIndexRef.current = index;
      },
    []
  );

  const handleDrop = useCallback(
    () => {
      if (!dragState.taskId || !dragState.fromColumn || !overColumnRef.current) {
        setDragState({ taskId: null, fromColumn: null });
        return;
      }

      const toColumn = overColumnRef.current;
      const visibleIndex = overIndexRef.current;

      const fullIndex = getFullIndexForId(toColumn, dragState.taskId);
      const targetIndex = fullIndex === -1 ? visibleIndex : fullIndex;

      dispatch({
        type: "MOVE_TASK",
        payload: {
          id: dragState.taskId,
          from: dragState.fromColumn,
          to: toColumn,
          index: targetIndex,
        },
      });

      setDragState({ taskId: null, fromColumn: null });
      overColumnRef.current = null;
      overIndexRef.current = 0;
    },
    [dispatch, dragState, getFullIndexForId]
  );

  return {
    dragState,
    handleDragStart,
    handleDragOver,
    handleDrop,
  };
}

