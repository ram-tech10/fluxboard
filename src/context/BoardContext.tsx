import { createContext } from "react";
import type { Dispatch } from "react";
import type { BoardState } from "../types/board";
import type { BoardAction } from "../types/actions";

export type BoardContextValue = {
  state: BoardState;
  dispatch: Dispatch<BoardAction>;
};

export const BoardContext = createContext<BoardContextValue | null>(null);

