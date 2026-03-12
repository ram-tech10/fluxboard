import React, { useEffect, useReducer } from "react";
import { boardReducer } from "../reducers/boardReducer";
import { initialState } from "../reducers/initialState";
import { BoardContext } from "./BoardContext";
import { useDebouncedLocalStorage, safelyHydrateFromLocalStorage } from "../hooks/useDebouncedLocalStorage";
import type { BoardState } from "../types/board";

interface BoardProviderProps {
  children: React.ReactNode;
}

export function BoardProvider({ children }: BoardProviderProps) {
  const [state, dispatch] = useReducer(boardReducer, initialState);

  useEffect(() => {
    const hydrated = safelyHydrateFromLocalStorage<BoardState>((parsed) => {
      if (!parsed || typeof parsed !== "object") return null;
      if (!("tasks" in parsed) || !("order" in parsed) || !("filters" in parsed)) {
        return null;
      }
      return parsed as BoardState;
    });

    if (hydrated) {
      dispatch({
        type: "HYDRATE",
        payload: {
          tasks: hydrated.tasks,
          order: hydrated.order,
          filters: hydrated.filters,
        },
      });
    }
  }, []);

  const { tasks, order, history, future } = state;
  useDebouncedLocalStorage({ tasks, order, history, future });

  return (
    <BoardContext.Provider value={{ state, dispatch }}>
      {children}
    </BoardContext.Provider>
  );
}
