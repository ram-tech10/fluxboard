import type { BoardState, TaskId, Task } from "../types/board";
import type { BoardAction } from "../types/actions";

const HISTORY_LIMIT = 15;

type BoardSnapshot = Omit<BoardState, "history" | "future">;

function takeSnapshot(state: BoardState): BoardSnapshot {
  const { history: _h, future: _f, ...rest } = state;
  return rest;
}

function pushHistory(state: BoardState): BoardState {
  const snapshot = takeSnapshot(state);
  const nextHistory =
    state.history.length >= HISTORY_LIMIT
      ? [...state.history.slice(1), snapshot]
      : [...state.history, snapshot];

  return {
    ...state,
    history: nextHistory,
    future: [],
  };
}

function removeTaskFromOrder(order: BoardState["order"], id: TaskId) {
  return {
    todo: order.todo.filter((taskId) => taskId !== id),
    inProgress: order.inProgress.filter((taskId) => taskId !== id),
    done: order.done.filter((taskId) => taskId !== id),
  };
}

function insertAt<T>(list: T[], index: number, item: T): T[] {
  const clampedIndex = Math.max(0, Math.min(index, list.length));
  return [...list.slice(0, clampedIndex), item, ...list.slice(clampedIndex)];
}

export function boardReducer(
  state: BoardState,
  action: BoardAction
): BoardState {
  switch (action.type) {
    case "ADD_TASK": {
      const base = pushHistory(state);
      const task = action.payload;

      return {
        ...base,
        tasks: {
          ...base.tasks,
          [task.id]: task,
        },
        order: {
          ...base.order,
          todo: [...base.order.todo, task.id],
        },
      };
    }

    case "UPDATE_TASK": {
      const { id, updates } = action.payload;
      const existing = state.tasks[id];
      if (!existing) return state;

      const base = pushHistory(state);
      const updated: Task = {
        ...existing,
        ...updates,
        updatedAt: Date.now(),
      };

      // If status changed, move between columns but keep history-controlled ordering
      const prevStatus = existing.status;
      const nextStatus = updated.status;

      let nextOrder = base.order;

      if (nextStatus && prevStatus !== nextStatus) {
        const without = removeTaskFromOrder(base.order, id);
        nextOrder = {
          ...without,
          [nextStatus === "in-progress" ? "inProgress" : nextStatus]:
            insertAt(
              without[
                nextStatus === "in-progress" ? "inProgress" : nextStatus
              ],
              without[
                nextStatus === "in-progress" ? "inProgress" : nextStatus
              ].length,
              id
            ),
        };
      }

      return {
        ...base,
        tasks: {
          ...base.tasks,
          [id]: updated,
        },
        order: nextOrder,
      };
    }

    case "DELETE_TASK": {
      const { id } = action.payload;
      if (!state.tasks[id]) return state;

      const base = pushHistory(state);
      const { [id]: _removed, ...restTasks } = base.tasks;

      return {
        ...base,
        tasks: restTasks,
        order: removeTaskFromOrder(base.order, id),
      };
    }

    case "MOVE_TASK": {
      const base = pushHistory(state);
      const { id, from, to, index } = action.payload;

      if (!base.tasks[id]) return state;

      const fromList = base.order[from];
      const toList = base.order[to];

      const fromIndex = fromList.indexOf(id);
      if (fromIndex === -1) return state;

      const nextFromList = [
        ...fromList.slice(0, fromIndex),
        ...fromList.slice(fromIndex + 1),
      ];

      const listWithout = from === to ? nextFromList : toList;
      const nextToList = insertAt(listWithout, index, id);

      return {
        ...base,
        order: {
          ...base.order,
          [from]: from === to ? nextToList : nextFromList,
          [to]: nextToList,
        },
        tasks: {
          ...base.tasks,
          [id]: {
            ...base.tasks[id],
            status:
              to === "inProgress"
                ? "in-progress"
                : (to as Task["status"]),
            updatedAt: Date.now(),
          },
        },
      };
    }

    case "SET_FILTER_TEXT": {
      return {
        ...state,
        filters: {
          ...state.filters,
          text: action.payload.text,
        },
      };
    }

    case "SET_FILTER_PRIORITY": {
      return {
        ...state,
        filters: {
          ...state.filters,
          priority: action.payload.priority,
        },
      };
    }

    case "UNDO": {
      if (state.history.length === 0) return state;

      const previous = state.history[state.history.length - 1];
      const remainingHistory = state.history.slice(0, -1);

      const currentSnapshot = takeSnapshot(state);

      return {
        ...previous,
        history: remainingHistory,
        future: [...state.future, currentSnapshot],
      };
    }

    case "REDO": {
      if (state.future.length === 0) return state;

      const next = state.future[state.future.length - 1];
      const remainingFuture = state.future.slice(0, -1);

      const currentSnapshot = takeSnapshot(state);

      return {
        ...next,
        history: [...state.history, currentSnapshot],
        future: remainingFuture,
      };
    }

    case "HYDRATE": {
      const payload = action.payload;

      if (
        !payload ||
        typeof payload !== "object" ||
        !payload.tasks ||
        !payload.order ||
        !payload.filters
      ) {
        return state;
      }

      const tasks: BoardState["tasks"] = payload.tasks;

      const order: BoardState["order"] = {
        todo: payload.order.todo ?? [],
        inProgress: payload.order.inProgress ?? [],
        done: payload.order.done ?? [],
      };

      const filters: BoardState["filters"] = {
        text: payload.filters.text ?? "",
        priority:
          payload.filters.priority === null
            ? null
            : Number(payload.filters.priority),
      };

      return {
        tasks,
        order,
        filters,
        history: [],
        future: [],
      };
    }

    default:
      return state;
  }
}