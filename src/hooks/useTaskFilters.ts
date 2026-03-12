import { useMemo } from "react";
import type { BoardState, TaskId, Task } from "../types/board";

export type ColumnKey = keyof BoardState["order"];

type FilteredColumn = {
  ids: TaskId[];
  tasksById: Record<TaskId, Task>;
};

export function useTaskFilters(
  state: BoardState
): Record<ColumnKey, FilteredColumn> {
  const { tasks, order, filters } = state;

  return useMemo(() => {
    const lowerText = filters.text.trim().toLowerCase();
    const priorityFilter = filters.priority;

    const matches = (task: Task) => {
      if (priorityFilter !== null && task.priority !== priorityFilter) {
        return false;
      }

      if (!lowerText) return true;

      const haystack = `${task.title} ${task.description}`.toLowerCase();
      return haystack.includes(lowerText);
    };

    const buildColumn = (columnKey: ColumnKey): FilteredColumn => {
      const ids: TaskId[] = [];
      const tasksById: Record<TaskId, Task> = {};

      for (const id of order[columnKey]) {
        const task = tasks[id];
        if (task && matches(task)) {
          ids.push(id);
          tasksById[id] = task;
        }
      }

      return { ids, tasksById };
    };

    return {
      todo: buildColumn("todo"),
      inProgress: buildColumn("inProgress"),
      done: buildColumn("done"),
    };
  }, [tasks, order, filters]);
}

