import { useCallback } from "react";
import type { Dispatch } from "react";
import type { Task } from "../types/board";
import type { BoardAction } from "../types/actions";

export function useTaskOperations(dispatch: Dispatch<BoardAction>) {
  const addTask = useCallback(
    (task: Task) => {
      dispatch({ type: "ADD_TASK", payload: task });
    },
    [dispatch]
  );

  const updateTask = useCallback(
    (id: string, updates: Partial<Task>) => {
      dispatch({ type: "UPDATE_TASK", payload: { id, updates } });
    },
    [dispatch]
  );

  const deleteTask = useCallback(
    (id: string) => {
      dispatch({ type: "DELETE_TASK", payload: { id } });
    },
    [dispatch]
  );

  return { addTask, updateTask, deleteTask };
}
