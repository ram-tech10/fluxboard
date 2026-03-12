import type { Task, BoardState } from "./board";

export type MoveTaskPayload = {
  id: string;
  from: keyof BoardState["order"];
  to: keyof BoardState["order"];
  index: number;
};

export type BoardAction =
  | { type: "ADD_TASK"; payload: Task }
  | { type: "UPDATE_TASK"; payload: { id: string; updates: Partial<Task> } }
  | { type: "DELETE_TASK"; payload: { id: string } }
  | { type: "MOVE_TASK"; payload: MoveTaskPayload }
  | { type: "SET_FILTER_TEXT"; payload: { text: string } }
  | { type: "SET_FILTER_PRIORITY"; payload: { priority: number | null } }
  | { type: "UNDO" }
  | { type: "REDO" }
  | {
      type: "HYDRATE";
      payload: Omit<BoardState, "history" | "future">;
    };